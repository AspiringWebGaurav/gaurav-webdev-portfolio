import { PACK_CORE_TEMPLATES } from "./templates/pack-core";
import { PACK_BUILDER_TEMPLATES } from "./templates/pack-builder";
import { PACK_ECOSYSTEM_TEMPLATES } from "./templates/pack-ecosystem";
import { PACK_OPS_TEMPLATES } from "./templates/pack-ops";

export {
  TEMPLATE_CATEGORIES,
  type NewsletterTemplate,
  type TemplateCategory,
} from "./templates/types";

export const BUILT_IN_TEMPLATES = [
  ...PACK_CORE_TEMPLATES,
  ...PACK_BUILDER_TEMPLATES,
  ...PACK_ECOSYSTEM_TEMPLATES,
  ...PACK_OPS_TEMPLATES,
];
