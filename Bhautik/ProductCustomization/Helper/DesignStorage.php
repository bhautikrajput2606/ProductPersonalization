<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Helper;

use Magento\Framework\App\Filesystem\DirectoryList;
use Magento\Framework\Exception\FileSystemException;
use Magento\Framework\Filesystem;
use Magento\Framework\UrlInterface;
use Magento\Store\Model\StoreManagerInterface;

class DesignStorage
{
    public const MEDIA_SUBDIR = 'bhautik/designs';

    public function __construct(
        private readonly Filesystem $filesystem,
        private readonly StoreManagerInterface $storeManager
    ) {
    }

    /**
     * @return array{png: string, design_file: string, current_time: int}
     * @throws FileSystemException
     */
    public function saveDesign(int $productId, string $previewData, string $designJson): array
    {
        $timestamp = time();
        $relativeDir = self::MEDIA_SUBDIR . '/' . $productId . '/' . $timestamp;
        $mediaDir = $this->filesystem->getDirectoryWrite(DirectoryList::MEDIA);
        $mediaDir->create($relativeDir);

        $pngRelative = $relativeDir . '/preview.png';
        $jsonRelative = $relativeDir . '/design.json';

        $binary = $this->decodeImageData($previewData);
        if ($binary === '') {
            throw new FileSystemException(__('Invalid design preview image.'));
        }

        $mediaDir->writeFile($pngRelative, $binary);
        $mediaDir->writeFile($jsonRelative, $designJson !== '' ? $designJson : '{}');

        return [
            'png' => $this->getMediaUrl($pngRelative),
            'design_file' => $jsonRelative,
            'current_time' => $timestamp,
        ];
    }

    public function getMediaUrl(string $relativePath): string
    {
        $base = $this->storeManager->getStore()->getBaseUrl(UrlInterface::URL_TYPE_MEDIA);
        return rtrim($base, '/') . '/' . ltrim($relativePath, '/');
    }

    private function decodeImageData(string $data): string
    {
        if (preg_match('#^data:image/[^;]+;base64,(.+)$#i', $data, $matches)) {
            $decoded = base64_decode($matches[1], true);
            return $decoded !== false ? $decoded : '';
        }

        $decoded = base64_decode($data, true);
        return $decoded !== false ? $decoded : '';
    }
}
