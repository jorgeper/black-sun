// black-sun's rename dialog: a name for an agent's tab or for a space, kept in kebab-case as it
// is typed (a space becomes "-", capitals become small letters; see kebab.js). Enter saves,
// Esc cancels; saved empty, the name goes back to Herdr's own.
// Opened as a dialog with props { kind: "tab" | "space", id, value?: the name it has now } by
// spaces-tree (its `rename` and `rename-space` commands: ⌘R, F2 and shift-F2 in keys.json),
// by the sidebar's menus (sidebar-menu) and by a double-click on a tab (black-sun-tabs).
import { View, div } from "gpui-kit";
import { ts } from "./textsize.js";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { run, props, closeOverlay, theme } from "herdr";
import { kebab, typing, cursor } from "./kebab.js";

export default class BlackSunRename extends View {
  init(_props, cx) {
    const text = kebab(props()?.value);
    this.input = InputState.new({ value: text, placeholder: "a-name-like-this" });
    if (text) this.input.set_selected_range({ start: 0, end: text.length });
    this.input.on("change", (_e, cx) => {
      // Rewritten only when it isn't kebab-case already, so this settles at once.
      const now = this.input.value();
      const want = typing(now);
      if (want !== now) {
        const at = cursor(now, this.input.selected_range().end);
        this.input.set_value(want);
        this.input.set_selected_range({ start: at, end: at });
      }
      cx.notify();
    });
    this.input.on("submit", () => this.submit());
    this.focusedInput = true;
    this.input.on("focus", (_e, cx) => { this.focusedInput = true; cx.notify(); });
    this.input.on("blur", (_e, cx) => { this.focusedInput = false; cx.notify(); });
    this.input.focus();
    cx.timer.after(600, () => this.input.focus());
    this.handle = cx.focus_handle();
  }

  submit() {
    const p = props() ?? {};
    closeOverlay(p.overlay);
    if (!p.id) return;
    run(p.kind === "space" ? "space.rename" : "tab.rename", { id: p.id, name: kebab(this.input.value()) });
  }

  render() {
    const t = theme();
    const p = props() ?? {};
    const button = (id, text, primary, action) => h_flex().id(id).h(32).px(14).items_center().rounded(8)
      .border_1().border_color(primary ? t.solid : t.input).bg(primary ? t.solid : t.raised)
      .text_color(primary ? t.solid_foreground : t.foreground).text_size(ts(12.5)).font_medium().cursor_pointer()
      .hover((s) => s.opacity(0.88)).on_click(action).child(text);
    return v_flex().id("bs-rename").track_focus(this.handle)
      .on_key_down((e, cx) => { if (e.key === "escape") { closeOverlay(p.overlay); cx.stop_propagation(); } })
      .w_full().min_h(0).p(18).bg(t.popover).text_color(t.foreground)
      .child(h_flex().items_center()
        .child(div().flex_1().text_size(ts(15)).font_semibold().child(p.kind === "space" ? "Rename space" : "Rename agent"))
        .child(div().text_size(ts(11)).text_color(t.dim).child("Esc")))
      .child(div().pt(16).pb(7).text_size(ts(11.5)).text_color(t.dim).child("Name"))
      .child(Input.new(this.input).h(36).px(10).rounded(9).border_1().border_color(this.focusedInput ? t.accent : t.input).bg(t.background).text_size(ts(12.8)).text_color(t.foreground))
      .child(div().pt(6).text_size(ts(11.5)).text_color(t.dim).child("Spaces become dashes as you type. Leave it empty for the automatic name."))
      .child(h_flex().pt(20).gap(8).justify_end()
        .child(button("bs-rename-cancel", "Cancel", false, () => closeOverlay(p.overlay)))
        .child(button("bs-rename-save", "Save", true, () => this.submit())));
  }
}
