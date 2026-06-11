<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Helper;

use Magento\Framework\Serialize\Serializer\Json;
use Magento\Quote\Model\Quote\Item\AbstractItem;

class DesignImage
{
    public function __construct(
        private readonly Json $json,
        private readonly DesignStorage $designStorage
    ) {
    }

    public function getPreviewUrlFromItem(AbstractItem $item): ?string
    {
        $buyRequest = $this->getBuyRequest($item);
        if (!$buyRequest) {
            return null;
        }

        if (!empty($buyRequest['png'])) {
            $png = trim((string)$buyRequest['png']);
            if ($png !== '') {
                return $this->normalizeImageUrl($png);
            }
        }

        if (!empty($buyRequest['design_preview'])) {
            return $this->normalizeImageUrl((string)$buyRequest['design_preview']);
        }

        return null;
    }

    public function getPreviewUrlFromOrderItem(\Magento\Sales\Model\Order\Item $item): ?string
    {
        $options = $item->getProductOptions();
        if (empty($options['info_buyRequest']) || !is_array($options['info_buyRequest'])) {
            return null;
        }

        $buyRequest = $options['info_buyRequest'];
        if (!empty($buyRequest['png'])) {
            return $this->normalizeImageUrl(trim((string)$buyRequest['png']));
        }

        return null;
    }

    public function isCustomizedItem(AbstractItem $item): bool
    {
        $buyRequest = $this->getBuyRequest($item);
        if (!$buyRequest) {
            return false;
        }

        return !empty($buyRequest['bhautik_customized'])
            || !empty($buyRequest['png'])
            || !empty($buyRequest['design_file']);
    }

    private function getBuyRequest(AbstractItem $item): ?array
    {
        $option = $item->getOptionByCode('info_buyRequest');
        if (!$option || !$option->getValue()) {
            return null;
        }

        try {
            $data = $this->json->unserialize($option->getValue());
        } catch (\InvalidArgumentException) {
            return null;
        }

        return is_array($data) ? $data : null;
    }

    private function normalizeImageUrl(string $url): string
    {
        if (preg_match('#^https?://#i', $url) || str_starts_with($url, '//')) {
            return $url;
        }

        return $this->designStorage->getMediaUrl($url);
    }
}
