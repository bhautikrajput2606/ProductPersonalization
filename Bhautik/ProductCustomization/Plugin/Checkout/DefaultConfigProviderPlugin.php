<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Plugin\Checkout;

use Bhautik\ProductCustomization\Helper\DesignImage;
use Magento\Checkout\Model\DefaultConfigProvider;
use Magento\Checkout\Model\Session as CheckoutSession;

class DefaultConfigProviderPlugin
{
    public function __construct(
        private readonly CheckoutSession $checkoutSession,
        private readonly DesignImage $designImage
    ) {
    }

    public function afterGetConfig(DefaultConfigProvider $subject, array $result): array
    {
        $quote = $this->checkoutSession->getQuote();
        if (!$quote || !$quote->getId()) {
            return $result;
        }

        if (!empty($result['quoteItemData']) && is_array($result['quoteItemData'])) {
            foreach ($result['quoteItemData'] as $index => $itemData) {
                $itemId = (int)($itemData['item_id'] ?? 0);
                $quoteItem = $quote->getItemById($itemId);
                if (!$quoteItem) {
                    continue;
                }
                $previewUrl = $this->designImage->getPreviewUrlFromItem($quoteItem);
                if ($previewUrl) {
                    $result['quoteItemData'][$index]['thumbnail'] = $previewUrl;
                }
            }
        }

        if (!empty($result['imageData']) && is_array($result['imageData'])) {
            foreach ($quote->getAllVisibleItems() as $quoteItem) {
                $itemId = (int)$quoteItem->getItemId();
                if (!isset($result['imageData'][$itemId])) {
                    continue;
                }
                $previewUrl = $this->designImage->getPreviewUrlFromItem($quoteItem);
                if ($previewUrl) {
                    $result['imageData'][$itemId]['src'] = $previewUrl;
                }
            }
        }

        return $result;
    }
}
