import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mountBridgeExperiment } from './bridge-scene.js';
import './NotFound.css';

const VIEW_MODES = [
  { id: 'parallax', label: 'Parallax' },
  { id: 'elevated', label: 'Elevated' },
  { id: 'closeup', label: 'Close-up' },
  { id: 'orbit', label: 'Orbit' },
];

const NotFound = () => {
  const nav = useNavigate();
  const canvasMountRef = useRef(null);
  const engineRef = useRef(null);

  const [isReady, setIsReady] = useState(false);
  const [webglUnsupported, setWebglUnsupported] = useState(false);
  const [cameraMode, setCameraMode] = useState('parallax');
  const [isSettled, setIsSettled] = useState(false);
  const [theme, setTheme] = useState(() =>
    document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
  );

  // Keep 3D engraving synchronized with Ref.Design's global data-theme attribute
  useEffect(() => {
    const syncTheme = () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      setTheme(next);
      engineRef.current?.setTheme(next);
    };

    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    let engine = null;
    try {
      engine = mountBridgeExperiment(mountEl, {
        onReady: () => setIsReady(true),
        onWebGLUnsupported: () => {
          setWebglUnsupported(true);
          setIsReady(true);
        },
        onStageChange: (_stage, settled) => {
          setIsSettled(settled);
        },
      });
      engineRef.current = engine;
      const initialTheme =
        document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      engine.setTheme(initialTheme);
    } catch {
      setWebglUnsupported(true);
      setIsReady(true);
    }

    const onKeyDown = (e) => {
      if (!engineRef.current) return;
      if (e.key === 'Escape') {
        engineRef.current.setCameraMode('parallax');
        setCameraMode('parallax');
      } else if (e.key === 'r' || e.key === 'R') {
        engineRef.current.replay();
        setIsSettled(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (engine) {
        engine.dispose();
      }
      engineRef.current = null;
    };
  }, []);

  const handleCameraMode = (mode) => {
    setCameraMode(mode);
    engineRef.current?.setCameraMode(mode);
  };

  const handleToggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    engineRef.current?.setTheme(next);
  };

  const handleReplay = () => {
    setIsSettled(false);
    engineRef.current?.replay();
  };

  const handleBackHome = (e) => {
    e.preventDefault();
    if (cameraMode !== 'parallax') {
      handleCameraMode('parallax');
    }
    nav('/');
  };

  const isInspecting = cameraMode !== 'parallax';

  return (
    <main
      className={`notfound-stage${isReady ? ' is-ready' : ''}${theme === 'dark' ? ' is-dark' : ''}`}
    >
      {!webglUnsupported ? (
        <div
          ref={canvasMountRef}
          className={`notfound-canvas-mount${cameraMode === 'orbit' ? ' orbit-cursor' : ''}`}
          aria-label="Interactive 3D antique engraving of a horse-drawn stagecoach crossing a collapsing stone viaduct"
        />
      ) : (
        <div className="notfound-fallback">
          <img
            src="/assets/aistudio/Ruined_Bridge_and_Overturned_Carriage_f7eb108c.png"
            alt="Antique engraving of a collapsed stone bridge and overturned horse-drawn stagecoach"
            referrerPolicy="no-referrer"
          />
        </div>
      )}

      <div
        aria-hidden={isReady}
        className={`notfound-loading-veil${isReady ? ' is-hidden' : ''}`}
      >
        <span className="notfound-loading-label">Loading Engraving</span>
      </div>

      <section className={`notfound-hero${isInspecting ? ' is-dimmed' : ''}`}>
        <div className="notfound-reveal-mask">
          <h1 className="notfound-code">404</h1>
        </div>

        <div className="notfound-reveal-mask notfound-subhead-wrap">
          <p className="notfound-subhead">Looks like the road ends here.</p>
        </div>

        <p className="notfound-description">
          The page you&apos;re looking for may have moved, disappeared, or taken a different route.
        </p>

        <div className="notfound-cta-wrap">
          <a href="/" onClick={handleBackHome} className="notfound-cta-link">
            <span>Back to Home</span>
            <span aria-hidden="true" className="notfound-cta-arrow">
              &rarr;
            </span>
          </a>
        </div>
      </section>

      {!webglUnsupported && (
        <div className="notfound-controls-bar">
          <button
            type="button"
            onClick={handleReplay}
            className={isSettled ? 'is-settled-emphasis' : ''}
          >
            Replay
          </button>

          <span aria-hidden="true" className="notfound-sep">
            &middot;
          </span>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>

          <span aria-hidden="true" className="notfound-sep">
            /
          </span>

          <nav aria-label="Inspect 3D camera angles" className="notfound-controls-nav">
            {VIEW_MODES.map((item, idx) => (
              <React.Fragment key={item.id}>
                {idx > 0 && (
                  <span aria-hidden="true" className="notfound-sep">
                    &middot;
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleCameraMode(item.id)}
                  className={cameraMode === item.id ? 'is-active' : ''}
                >
                  {item.label}
                </button>
              </React.Fragment>
            ))}
          </nav>
        </div>
      )}
    </main>
  );
};

export default NotFound;
