/* One expression in three representations. The IR assumes two i32 arguments. */
const samples = {
  tokens: "IDENT(x)  PLUS  IDENT(y)  STAR  INTEGER(2)",
  ast: "Add(\n  Variable(x),\n  Multiply(Variable(y), Integer(2))\n)",
  ir: "define i32 @expr(i32 %x, i32 %y) {\n  %product = mul i32 %y, 2\n  %sum = add i32 %x, %product\n  ret i32 %sum\n}",
};
const controls = document.querySelectorAll("[data-sample]");
for (const control of controls) {
  control.addEventListener("click", () => {
    document.querySelector("#sample-output code").textContent = samples[control.dataset.sample];
    for (const peer of controls) peer.setAttribute("aria-pressed", String(peer === control));
  });
}
