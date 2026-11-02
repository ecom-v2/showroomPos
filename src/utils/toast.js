// Toast utility for future migration from alert() to toast notifications.
// Currently this is a placeholder that wraps alert().
// To use a proper toast library (e.g., react-hot-toast), install it and
// replace the implementations below.

export const showToast = (message, type = 'info') => {
  // TODO: Replace with a proper toast library (e.g., react-hot-toast)
  // Example with react-hot-toast:
  // if (type === 'error') toast.error(message);
  // else if (type === 'success') toast.success(message);
  // else toast(message);
  alert(message);
};

export const showError = (message) => showToast(message, 'error');
export const showSuccess = (message) => showToast(message, 'success');
export const showInfo = (message) => showToast(message, 'info');

export default { showToast, showError, showSuccess, showInfo };
