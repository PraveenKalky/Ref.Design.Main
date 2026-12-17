"use client";

import { createElement, forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { normalize } from "../../src/configuration.js";
import { mountClotheslineGallery } from "../../src/clothesline-gallery.js";

const EMPTY = Object.freeze({});

export const ClotheslineGallery = forwardRef(function ClotheslineGallery(
  { options = EMPTY, onReady, onError, style, children, dangerouslySetInnerHTML, ...props }, ref,
) {
  if (children != null || dangerouslySetInnerHTML != null) throw new TypeError("ClotheslineGallery manages its host contents.");
  const host = useRef(null);
  const live = useRef(null);
  const latest = useRef({ options, onReady, onError });
  latest.current = { options, onReady, onError };
  const handle = useRef(null);
  if (!handle.current) {
    handle.current = Object.freeze({
      getState: () => live.current?.getState(),
      next: () => live.current?.next(),
      previous: () => live.current?.previous(),
    });
  }
  useImperativeHandle(ref, () => handle.current, []);
  const lastOptions = useRef(null);
  const announced = useRef(null);
  useEffect(() => {
    const controller = mountClotheslineGallery(host.current, latest.current.options);
    live.current = controller;
    lastOptions.current = latest.current.options;
    return () => { live.current = null; controller.destroy(); };
  }, []);
  useEffect(() => {
    let active = true;
    const controller = live.current;
    const work = lastOptions.current === options ? controller.ready : controller.update(normalize(options));
    lastOptions.current = options;
    work.then(() => {
      if (active && announced.current !== controller) {
        announced.current = controller;
        latest.current.onReady?.(handle.current);
      }
    }, error => { if (active) latest.current.onError?.(error); });
    return () => { active = false; };
  }, [options]);
  return createElement("div", { ...props, ref: host, style: { height: 580, ...style }, "data-delivery-adapter": "react" });
});
export default ClotheslineGallery;
