import { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useOpenChatFileRef } from "../../hooks/use-preview-target";
import { api } from "../../lib/api";
import { generatedImagesFromResult, type GeneratedImageEntry } from "../../lib/generated-image-payload";
import { useReferencedImageDataUrl } from "../../lib/use-referenced-image-data-url";
import { useAppStore } from "../../stores/app-store";
import { ImageViewer } from "../../features/chat/transcript/ImageViewer";
import { ImageViewerThumbnail, type LocalImageViewerItem } from "../../features/chat/transcript/ImageViewerThumbnail";
import { generatedImageDownloadName } from "../../features/chat/transcript/generated-image-download";
import "./gallery-tab.css";

function useGalleryViewerItem() {
  const { t } = useTranslation();
  const sessionId = useAppStore((state) => state.activeSessionId);
  const openFile = useOpenChatFileRef();
  return useCallback((image: GeneratedImageEntry): LocalImageViewerItem => ({
    kind: "local",
    key: image.path,
    label: t("settings.generatedImage", { index: image.index + 1 }),
    thumbnailText: String(image.index + 1),
    path: image.path,
    mimeType: image.mimeType,
    downloadName: (dataUrl) => generatedImageDownloadName(dataUrl, image.index),
    openInSidePanel: () => void openFile(image.path),
    reveal: () => {
      void api.fsReveal(image.path, sessionId ?? undefined).catch(() => {
        useAppStore.getState().showToast(t("settings.imageRevealFailed"), { variant: "error" });
      });
    },
  }), [openFile, sessionId, t]);
}

function GalleryThumb({
  image,
  item,
  onOpen,
}: {
  image: GeneratedImageEntry;
  item: LocalImageViewerItem;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const dataUrl = useReferencedImageDataUrl(image.path, image.mimeType);
  return (
    <button
      type="button"
      className="gallery-tab__item"
      title={t("chat.imagePreview.open")}
      aria-label={t("settings.generatedImage", { index: image.index + 1 })}
      onClick={onOpen}
    >
      {dataUrl ? (
        <img src={dataUrl} alt={t("settings.generatedImage", { index: image.index + 1 })} />
      ) : (
        <ImageViewerThumbnail item={item} selected={false} onSelect={onOpen} className="gallery-tab__placeholder" />
      )}
    </button>
  );
}

/**
 * Side-panel gallery of images generated in the active conversation. The
 * generated-images card stays in the transcript; this view collects every
 * successful output of the session in one place and opens automatically when
 * a new image finishes.
 */
export function GalleryTab() {
  const { t } = useTranslation();
  const messages = useAppStore((state) => state.messages);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const focusReturnRef = useRef<HTMLElement | null>(null);
  const viewerItem = useGalleryViewerItem();
  const images = useMemo(() => {
    const out: Array<GeneratedImageEntry & { key: string }> = [];
    for (const message of messages) {
      if (message.toolName !== "GenerateImages" || !message.toolResult) continue;
      for (const image of generatedImagesFromResult(message.toolResult)) {
        out.push({ ...image, key: `${message.toolCallId ?? message.id}:${image.index}:${image.path}` });
      }
    }
    return out;
  }, [messages]);
  const items = useMemo(() => images.map(viewerItem), [images, viewerItem]);
  return (
    <div className="gallery-tab">
      <header className="gallery-tab__head">
        <strong>{t("panel.gallery.title")}</strong>
        <small>{t("panel.gallery.count", { count: images.length })}</small>
      </header>
      {images.length === 0 ? (
        <p className="gallery-tab__empty">{t("panel.gallery.empty")}</p>
      ) : (
        <div className="gallery-tab__grid">
          {images.map((image, position) => (
            <GalleryThumb
              key={image.key}
              image={image}
              item={items[position]}
              onOpen={() => {
                if (document.activeElement instanceof HTMLElement) {
                  focusReturnRef.current = document.activeElement;
                }
                setViewerIndex(position);
              }}
            />
          ))}
        </div>
      )}
      {viewerIndex !== null && items[viewerIndex] ? (
        <ImageViewer
          items={items}
          showThumbnails={items.length > 1}
          selectedIndex={viewerIndex}
          onSelect={setViewerIndex}
          onClose={() => setViewerIndex(null)}
          focusReturnRef={focusReturnRef}
        />
      ) : null}
    </div>
  );
}