<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Plugin\Checkout;

use Bhautik\ProductCustomization\Helper\DesignImage;
use Magento\Checkout\Model\Cart\ImageProvider;
use Magento\Quote\Api\CartItemRepositoryInterface;

class ImageProviderPlugin
{
    public function __construct(
        private readonly CartItemRepositoryInterface $itemRepository,
        private readonly DesignImage $designImage
    ) {
    }

    public function afterGetImages(ImageProvider $subject, array $result, $cartId): array
    {
        try {
            $items = $this->itemRepository->getList((int)$cartId);
            foreach ($items as $cartItem) {
                $itemId = (int)$cartItem->getItemId();
                if (!isset($result[$itemId])) {
                    continue;
                }
                $previewUrl = $this->designImage->getPreviewUrlFromItem($cartItem);
                if ($previewUrl) {
                    $result[$itemId]['src'] = $previewUrl;
                }
            }
        } catch (\Exception) {
            // Keep default images if quote lookup fails.
        }

        return $result;
    }
}
