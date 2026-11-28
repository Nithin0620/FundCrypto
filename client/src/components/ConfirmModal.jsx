import React from 'react';

const ConfirmModal = ({ open, title, message, confirmText = 'Confirm', cancelText = 'Cancel', onConfirm, onCancel, danger = false }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-20 bg-[rgba(0,0,0,0.7)] flex items-center justify-center p-4">
      <div className="w-full max-w-[460px] bg-[#1c1c24] rounded-[16px] p-6 border border-[#3a3a43]">
        <h3 className="font-epilogue font-semibold text-[20px] text-white">{title}</h3>
        <p className="mt-3 font-epilogue text-[14px] leading-[22px] text-[#808191]">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-[10px] bg-[#2c2f32] font-epilogue text-[14px] text-white hover:bg-[#3a3a43] transition-colors"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-[10px] font-epilogue text-[14px] text-white transition-colors ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#1dc071] hover:bg-[#18a85f]'}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
