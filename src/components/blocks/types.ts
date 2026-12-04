import type { ReactNode } from "react";

import type { Config } from "@/payload/payload-types";

/** Every block slug in the CMS. */
export type BlockSlug = keyof Config["blocks"];

/** The data of one block, as stored by Payload (has `blockType`). */
export type BlockData<K extends BlockSlug = BlockSlug> = Config["blocks"][K];

/** Page-level values some blocks need (they were passed down the same way under Storyblok). */
export type BlockContext = {
  productType?: string | null;
  isCarrierPage?: boolean;
};

export type BlockProps<K extends BlockSlug> = { block: BlockData<K>; context: BlockContext };

export type BlockComponent<K extends BlockSlug> = (
  props: BlockProps<K>
) => ReactNode | Promise<ReactNode>;

/**
 * Block slug → renderer. Partial while blocks are being ported (P2); the final P2 pull request
 * makes it complete, so a block without a renderer fails the type check.
 */
export type BlockRegistry = { [K in BlockSlug]?: BlockComponent<K> };
