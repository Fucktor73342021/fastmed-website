'use client';

import React from 'react';
import { FLASHMED_ANDROID_APP_URL } from '@/lib/doctorTaxonomy';

export default function GlobalAndroidAppButton() {
  return (
    <>
      <a
        href={FLASHMED_ANDROID_APP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Download the FlashMed Android App on Google Play"
        className="fm-download-app-fab"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          style={{ flexShrink: 0 }}
        >
          <path
            d="M4.5 3.6C4.18 3.94 4 4.46 4 5.14V18.86C4 19.54 4.18 20.06 4.5 20.4L4.62 20.51L12.31 12.82V12V11.18L4.62 3.49L4.5 3.6Z"
            fill="#32BBFF"
          />
          <path
            d="M14.87 15.38L12.31 12.82V12V11.18L14.87 8.62L14.96 8.67L18 10.4C18.87 10.89 18.87 11.71 18 12.2L14.96 13.93L14.87 15.38Z"
            fill="#FFCE00"
          />
          <path
            d="M14.96 13.93L12.31 12L4.5 19.81C4.88 20.21 5.5 20.26 6.21 19.86L14.96 13.93Z"
            fill="#F14336"
          />
          <path
            d="M14.96 10.07L6.21 4.14C5.5 3.74 4.88 3.79 4.5 4.19L12.31 12L14.96 10.07Z"
            fill="#00F076"
          />
        </svg>
        <span>Download Android App</span>
      </a>

      <style jsx>{`
        .fm-download-app-fab {
          position: fixed;
          right: 18px;
          bottom: 20px;
          z-index: 130;
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 11px 16px;
          border-radius: 999px;
          background: #0f172a;
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow: 0 10px 28px rgba(15, 23, 42, 0.28);
          font-family: var(--font-body, Inter, sans-serif);
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.1px;
          text-decoration: none;
          transition: transform 150ms ease, background 150ms ease, box-shadow 150ms ease;
          white-space: nowrap;
        }
        .fm-download-app-fab:hover {
          transform: translateY(-2px);
          background: #1a6bcc;
          box-shadow: 0 14px 32px rgba(26, 107, 204, 0.36);
        }
        @media (max-width: 1023px) {
          .fm-download-app-fab {
            right: 12px;
            bottom: 76px;
            padding: 9px 13px;
            font-size: 12px;
          }
        }
      `}</style>
    </>
  );
}
