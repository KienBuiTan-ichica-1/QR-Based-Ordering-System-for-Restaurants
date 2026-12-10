import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Xác nhận',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidthClass="max-w-md">
      <p className="text-sm text-slate-600">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="secondary" disabled={loading} onClick={onCancel}>
          Huỷ
        </Button>
        <Button
          type="button"
          variant={danger ? 'danger' : 'primary'}
          disabled={loading}
          onClick={() => void onConfirm()}
        >
          {loading ? 'Đang xử lý...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
