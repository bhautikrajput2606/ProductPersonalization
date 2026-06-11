<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Plugin\Cart;

use Bhautik\ProductCustomization\Helper\DesignImage;
use Magento\Checkout\Block\Cart\Item\Renderer;
use Magento\Checkout\Model\Cart;
class Image
{
    public function __construct(
        private readonly Cart $cart,
        private readonly DesignImage $designImage
    ) {
    }

    /**
     * @param Renderer $subject
     * @param \Magento\Catalog\Block\Product\Image $result
     * @return \Magento\Catalog\Block\Product\Image
     */
    public function afterGetImage(Renderer $subject, $result)
    {
        $quoteItem = $this->cart->getQuote()->getItemById((int)$subject->getItem()->getId());
        if (!$quoteItem) {
            return $result;
        }

        $previewUrl = $this->designImage->getPreviewUrlFromItem($quoteItem);
        if ($previewUrl) {
            $result->setImageUrl($previewUrl);
            $result->setHeight(100);
        }

        return $result;
    }
}
