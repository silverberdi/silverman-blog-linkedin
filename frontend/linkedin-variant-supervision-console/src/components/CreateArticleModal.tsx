import { ArticleUploadModal } from "./ArticleUploadModal";

/** Editorial entry point: owns the one-file validation/commit workflow. */
export function CreateArticleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <ArticleUploadModal open={open} onClose={onClose} />;
}
