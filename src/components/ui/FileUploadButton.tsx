import React, { useRef } from 'react';
import { Button, type ButtonProps } from './Button';

interface FileUploadButtonProps {
  accept?: string;
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  icon?: React.ReactNode;
  children: React.ReactNode;
  onFileSelect: (file: File) => void | Promise<void>;
}

export const FileUploadButton: React.FC<FileUploadButtonProps> = ({
  accept,
  variant = 'secondary',
  size = 'sm',
  icon,
  children,
  onFileSelect
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: 'none' }}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) await onFileSelect(file);
        }}
      />
      <Button
        type="button"
        variant={variant}
        size={size}
        icon={icon}
        onClick={() => inputRef.current?.click()}
      >
        {children}
      </Button>
    </>
  );
};
