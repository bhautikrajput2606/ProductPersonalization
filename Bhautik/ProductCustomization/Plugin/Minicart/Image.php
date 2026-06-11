<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Plugin\Minicart;

use Bhautik\ProductCustomization\Helper\DesignImage;
use Magento\Checkout\CustomerData\AbstractItem;
use Magento\Checkout\Model\Cart;
use Magento\Framework\UrlInterface;

class Image
{
    public function __construct(
        private readonly Cart $cart,
        private readonly DesignImage $designImage,
        private readonly UrlInterface $url
    ) {
    }

    public function aroundGetItemData(AbstractItem $subject, \Closure $proceed, $item)
    {
        $result = $proceed($item);
        $quoteItem = $this->cart->getQuote()->getItemById((int)$item->getId());

        if (!$quoteItem) {
            return $result;
        }

        $previewUrl = $this->designImage->getPreviewUrlFromItem($quoteItem);
        if ($previewUrl) {
            $result['product_image']['src'] = $previewUrl;
            $result['is_personalised_product'] = true;
            $result['configure_url'] = $this->url->getUrl(
                'productcustomization/index/index',
                ['id' => $item->getProduct()->getId()]
            );
        }

        return $result;
    }
}
