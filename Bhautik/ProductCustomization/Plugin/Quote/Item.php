<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Plugin\Quote;

use Bhautik\ProductCustomization\Helper\DesignImage;
use Magento\Quote\Model\Quote\Item as QuoteItem;

class Item
{
    public function __construct(
        private readonly DesignImage $designImage
    ) {
    }

    public function aroundRepresentProduct(QuoteItem $subject, \Closure $proceed, $product)
    {
        if ($this->designImage->isCustomizedItem($subject)) {
            return false;
        }

        return $proceed($product);
    }
}
