if (!("commandForElement" in HTMLButtonElement.prototype)) {
  for (const trigger of document.querySelectorAll('button[commandfor][command="show-modal"]')) {
    const dialog = document.getElementById(trigger.getAttribute("commandfor"));

    if (dialog?.showModal) {
      trigger.addEventListener("click", () => {
        trigger.focus({ preventScroll: true });
        dialog.showModal();
      });
    }
  }
}
