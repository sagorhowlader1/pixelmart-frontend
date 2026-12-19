interface ImageUploadStatusProps {
  isUploading: boolean;
  uploadingLabel: string;
  error: string | null;
}

export function ImageUploadStatus({
  isUploading,
  uploadingLabel,
  error,
}: ImageUploadStatusProps): React.JSX.Element {
  return (
    <>
      {isUploading ? (
        <p role="status" aria-live="polite" className="text-xs font-medium text-sky-700">
          {uploadingLabel}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </>
  );
}
