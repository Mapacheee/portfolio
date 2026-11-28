if (!("commandForElement" in HTMLButtonElement.prototype)) {
  const dialog = document.getElementById("synapse-architecture");
  const trigger = document.querySelector('[commandfor="synapse-architecture"]');

  if (dialog?.showModal && trigger) {
    trigger.addEventListener("click", () => {
      trigger.focus({ preventScroll: true });
      dialog.showModal();
    });
  }
}
