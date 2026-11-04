/**
 * Content-model helpers shared by model-snapshot.ts and model-patch.ts.
 *
 * `cleanFields` keeps only what the Contentful API needs in an `update_content_type` payload
 * (no `disabled`/`omitted` noise). `liveFields` reads one type's fields from the connected space.
 */
import { cma } from "./cma";

export type Validation = {
  size?: { min?: number; max?: number };
  in?: (string | number)[];
  linkContentType?: string[];
  unique?: boolean;
  [k: string]: unknown;
};

export type Field = {
  id: string;
  name: string;
  type: string;
  required?: boolean;
  localized?: boolean;
  linkType?: string;
  validations?: Validation[];
  items?: { type: string; linkType?: string; validations?: Validation[] };
  defaultValue?: unknown;
  disabled?: boolean;
  omitted?: boolean;
};

/** The fields of one content type in the connected space, or undefined when it doesn't exist. */
export async function liveFields(id: string): Promise<Field[] | undefined> {
  const t = await cma<{ fields: Field[] }>(`/content_types/${id}`);
  return t?.fields;
}

/** Strips a field list down to the properties `update_content_type` needs. */
export function cleanFields(fields: Field[]): Record<string, unknown>[] {
  return fields.map((f) => {
    const o: Record<string, unknown> = {
      id: f.id,
      name: f.name,
      type: f.type,
      required: !!f.required,
      localized: !!f.localized,
    };
    if (f.linkType) o.linkType = f.linkType;
    if (f.validations?.length) o.validations = f.validations;
    if (f.items) {
      const items: Record<string, unknown> = { type: f.items.type };
      if (f.items.linkType) items.linkType = f.items.linkType;
      if (f.items.validations?.length) items.validations = f.items.validations;
      o.items = items;
    }
    if (f.defaultValue) o.defaultValue = f.defaultValue;
    return o;
  });
}
