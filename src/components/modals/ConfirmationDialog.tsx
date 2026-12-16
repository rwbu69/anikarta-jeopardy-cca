import React from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from '../ui';

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
  confirmDisabled?: boolean;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  destructive = true,
  confirmDisabled = false
}) => {
  if (!open) return null;

  return createPortal(
    <div className="confirmation-overlay" role="presentation">
      <div className="confirmation-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirmation-title">
        <Button
          variant="ghost"
          isIconOnly
          size="sm"
          className="confirmation-close"
          onClick={onCancel}
          aria-label="Batal"
          icon={<X size={16} />}
        />
        <div className="confirmation-icon" aria-hidden="true">
          <AlertTriangle size={22} />
        </div>
        <h2 id="confirmation-title" className="confirmation-title">{title}</h2>
        <p className="confirmation-description">{description}</p>
        <div className="confirmation-actions">
          <Button variant="secondary" onClick={onCancel}>Batalkan</Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};
