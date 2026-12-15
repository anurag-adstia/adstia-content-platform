import { $dfs, mergeRegister } from '@lexical/utils';
import { $getRoot, type LexicalEditor, type LexicalNode } from 'lexical';

import { newId } from '@/studio/lib/lists';

import { $isBlockNode, $isUploadNode, BlockNode, UploadNode } from './nodes';

/** The id of an embedded block or file, or undefined. */
const idOf = (node: LexicalNode): unknown =>
  $isBlockNode(node) ? node.getFields().id : $isUploadNode(node) ? node.getData().id : undefined;

/** Another embedded block or file in the text has this node's id. */
const $clashes = (node: BlockNode | UploadNode): boolean => {
  const id = idOf(node);
  if (typeof id !== 'string' || !id) return false;
  return $dfs($getRoot()).some(
    ({ node: other }) => other.getKey() !== node.getKey() && idOf(other) === id,
  );
};

/**
 * Each embedded block and file keeps an id of its own in a text. Copy and paste (and Lexical's
 * clipboard) bring a block back with the id it had, and the studio finds blocks by id
 * ("<text path>#<id>"): the panel and toolbar of the copy would act on the original. The pasted
 * one gets a new id. Only a node created or changed in an update is checked (a transform), so
 * loading a text changes nothing.
 */
export function registerUniqueIds(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerNodeTransform(BlockNode, (node) => {
      if ($clashes(node)) node.setFields({ ...node.getFields(), id: newId() });
    }),
    editor.registerNodeTransform(UploadNode, (node) => {
      if ($clashes(node)) node.setData({ ...node.getData(), id: newId() });
    }),
  );
}
