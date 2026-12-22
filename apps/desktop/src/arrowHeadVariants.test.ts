import { describe, expect, it } from "vitest";
import type { GraphicObject } from "@chemdraft/chem-core";
import { createNewDrawingDocument, insertNativeArtGraphicObject, isNativeArrowGraphic } from "./documentWorkflow";
import toolsets from "./toolsets/desktop-toolsets.json";

function placed(commandId: string): GraphicObject {
  const document = insertNativeArtGraphicObject(createNewDrawingDocument(), { x: 300, y: 300 }, commandId);
  const object = document.pages[0]!.objects.find((candidate): candidate is GraphicObject => candidate.type === "graphic");
  if (!object) throw new Error(`${commandId} placed nothing`);
  return object;
}

const families = ["reactionArrow", "reactionArrowDashed", "resonanceArrow", "noReactionArrow"] as const;
const heads = {
  Narrow: { kind: "filled-arrow", sizePx: 16, widthScale: 0.5 },
  "": { kind: "filled-arrow", sizePx: 16 },
  Bold: { kind: "filled-arrow", sizePx: 24 }
} as const;

describe("arrow head variants", () => {
  it.each(families)("gives %s the narrow, standard and large head, changing nothing else", (family) => {
    const standard = placed(`tool.art.${family}`);
    for (const [suffix, head] of Object.entries(heads)) {
      const arrow = placed(`tool.art.${family}${suffix}`);
      expect(arrow.data.markerEnd).toEqual(head);
      // Only the double-headed arrow has a second head, the same as the first.
      expect(arrow.data.markerStart).toEqual(family === "resonanceArrow" ? head : undefined);
      expect(arrow.data.shaftMark).toBe(standard.data.shaftMark);
      expect(arrow.style.strokeDasharray).toBe(standard.style.strokeDasharray);
      expect(isNativeArrowGraphic(arrow)).toBe(true);
    }
  });

  it("lists every arrow in the menu, one row per arrow: narrow, standard, large", () => {
    const menus: { columns: number; items: { commandId: string }[] }[] = [];
    const visit = (node: unknown): void => {
      if (Array.isArray(node)) node.forEach(visit);
      else if (node && typeof node === "object") {
        const record = node as Record<string, unknown>;
        if (record.id === "arrow-tools" && record.type === "command-grid") menus.push(record as never);
        Object.values(record).forEach(visit);
      }
    };
    visit(toolsets);
    expect(menus.length).toBeGreaterThan(0);
    for (const menu of menus) {
      expect(menu.columns).toBe(3);
      expect(menu.items.slice(0, 12).map((item) => item.commandId)).toEqual(
        families.flatMap((family) => ["Narrow", "", "Bold"].map((suffix) => `tool.art.${family}${suffix}`))
      );
    }
  });
});
