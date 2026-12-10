import React from 'react';
import { ArrowLeft, ArrowClockwise } from '@phosphor-icons/react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoBack = () => {
    window.location.hash = '#/sections';
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          padding: '40px 20px',
          textAlign: 'center',
          color: 'var(--dv-text, #111111)',
          background: 'transparent'
        }}>
          <div style={{
            maxWidth: '440px',
            width: '100%',
            background: 'var(--dv-surface-dark, #f5f5f5)',
            borderRadius: '16px',
            cornerShape: 'squircle',
            WebkitCornerShape: 'squircle',
            padding: '32px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
            boxShadow: 'none'
          }}>
            <h2 style={{
              fontSize: '18px',
              fontWeight: 600,
              margin: 0,
              letterSpacing: '-0.01em'
            }}>
              Something went wrong loading this page
            </h2>
            <p style={{
              fontSize: '13.5px',
              color: 'var(--dv-text-ghost, #666666)',
              margin: 0,
              lineHeight: 1.5
            }}>
              An unexpected error occurred while rendering this section. You can return to the gallery or reload.
            </p>
            <div style={{
              display: 'flex',
              gap: '10px',
              marginTop: '12px',
              width: '100%',
              justifyContent: 'center'
            }}>
              <button
                type="button"
                onClick={this.handleGoBack}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 16px',
                  fontSize: '13px',
                  fontWeight: 500,
                  borderRadius: '9999px',
                  border: 'none',
                  outline: 'none',
                  background: 'var(--dv-bg, #ffffff)',
                  color: 'var(--dv-text, #111111)',
                  cursor: 'pointer'
                }}
              >
                <ArrowLeft size={15} weight="bold" />
                <span>Back to Sections</span>
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 16px',
                  fontSize: '13px',
                  fontWeight: 500,
                  borderRadius: '9999px',
                  border: 'none',
                  background: 'var(--dv-brand-yellow, #FDE047)',
                  color: '#000000',
                  cursor: 'pointer'
                }}
              >
                <ArrowClockwise size={15} weight="bold" />
                <span>Reload</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
