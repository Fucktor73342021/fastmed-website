'use client';

import React, { useState } from 'react';
import { formatFee, isPartneredMode } from '@/lib/doctorTypes';

interface PartnerConsentBoxProps {
  bookingMode?: string | null;
  clinicName?: string | null;
  amountDue?: number;
  consultationFee?: number;
  checked: boolean;
  onChange: (next: boolean) => void;
}

export default function PartnerConsentBox({
  bookingMode,
  clinicName,
  amountDue = 0,
  consultationFee = 0,
  checked,
  onChange,
}: PartnerConsentBoxProps) {
  const [expanded, setExpanded] = useState(false);
  const partnered = isPartneredMode(bookingMode);
  const clinicLabel = clinicName?.trim() || 'this clinic';

  if (partnered) {
    const modeNote =
      String(bookingMode).toLowerCase() === 'partial'
        ? `${formatFee(amountDue)} is collected online now as a clinic booking advance${consultationFee > amountDue ? `, and the remaining ${formatFee(consultationFee - amountDue)} is settled at ${clinicLabel}` : ''}.`
        : `The consultation fee of ${formatFee(amountDue || consultationFee)} is collected online on behalf of ${clinicLabel}.`;

    return (
      <div style={{
        borderRadius: 12,
        border: checked ? '1.5px solid #1a6bcc' : '1.5px solid #cbd5e1',
        background: checked ? '#f8fbff' : '#f8fafc',
        padding: '12px 14px',
        transition: 'all 150ms',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
          <span style={{ fontSize: 11.5, fontWeight: 800, color: '#1a6bcc', letterSpacing: '0.3px' }}>
            AUTHORIZED CLINIC PARTNER BOOKING
          </span>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            style={{
              background: 'none',
              border: 'none',
              color: '#1a6bcc',
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              padding: 0,
            }}
          >
            {expanded ? 'Hide details' : 'View terms'}
          </button>
        </div>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            style={{ marginTop: 3, width: 17, height: 17, accentColor: '#1a6bcc', flexShrink: 0 }}
          />
          <span style={{ fontSize: 12.5, color: '#334155', lineHeight: 1.5 }}>
            I authorize <strong>FlashMed</strong> to schedule my OPD appointment with{' '}
            <strong>{clinicLabel}</strong> and process my online booking fee securely. {modeNote}
          </span>
        </label>

        {expanded && (
          <div style={{
            marginTop: 10,
            paddingTop: 10,
            borderTop: '1px dashed #cbd5e1',
            fontSize: 12,
            color: '#475569',
            lineHeight: 1.55,
          }}>
            FlashMed acts as the clinic&apos;s authorized digital scheduling and payment facilitation partner.
            Clinic hours, queue speed, and medical care are managed by {clinicLabel}. Refunds follow{' '}
            <a href="/refund-policy" style={{ color: '#1a6bcc', textDecoration: 'underline' }}>FlashMed&apos;s Refund Policy</a>.
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{
      borderRadius: 12,
      border: checked ? '1.5px solid #16a34a' : '1.5px solid #cbd5e1',
      background: checked ? '#f0fdf4' : '#f8fafc',
      padding: '12px 14px',
      transition: 'all 150ms',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
        <span style={{ fontSize: 11.5, fontWeight: 800, color: '#15803d', letterSpacing: '0.3px' }}>
          PAY AT CLINIC APPOINTMENT
        </span>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          style={{
            background: 'none',
            border: 'none',
            color: '#15803d',
            fontSize: 11.5,
            fontWeight: 700,
            cursor: 'pointer',
            padding: 0,
          }}
        >
          {expanded ? 'Hide details' : 'Learn more'}
        </button>
      </div>

      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          style={{ marginTop: 3, width: 17, height: 17, accentColor: '#16a34a', flexShrink: 0 }}
        />
        <span style={{ fontSize: 12.5, color: '#334155', lineHeight: 1.5 }}>
          I understand this appointment has <strong>₹0 online fee</strong>. FlashMed submits my queue request to{' '}
          <strong>{clinicLabel}</strong> and any consultation fee
          {consultationFee > 0 ? ` (${formatFee(consultationFee)})` : ''} is payable directly at the clinic.
        </span>
      </label>

      {expanded && (
        <div style={{
          marginTop: 10,
          paddingTop: 10,
          borderTop: '1px dashed #bbf7d0',
          fontSize: 12,
          color: '#475569',
          lineHeight: 1.55,
        }}>
          FlashMed connects you directly to {clinicLabel}&apos;s OPD queue without intermediary online charges.
          Please carry valid ID when visiting the clinic and cancel early if you cannot attend.
        </div>
      )}
    </div>
  );
}
