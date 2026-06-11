<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Plugin\Adminhtml\Order;

use Bhautik\ProductCustomization\Helper\DesignImage;
use Magento\Framework\DataObject;
use Magento\Sales\Block\Adminhtml\Order\View\Items\Renderer\DefaultRenderer;

class ItemRenderer
{
    public function __construct(
        private readonly DesignImage $designImage
    ) {
    }

    public function afterGetColumnHtml(DefaultRenderer $subject, string $html, DataObject $item, $column, $field = null): string
    {
        if ($column !== 'name' && $column !== 'product') {
            return $html;
        }

        if (!$item instanceof \Magento\Sales\Model\Order\Item) {
            return $html;
        }

        $previewUrl = $this->designImage->getPreviewUrlFromOrderItem($item);
        if (!$previewUrl) {
            return $html;
        }

        $imageHtml = '<div class="bhautik-admin-design-preview" style="margin-bottom:8px;">'
            . '<img src="' . htmlspecialchars($previewUrl, ENT_QUOTES) . '" alt="Custom Design" '
            . 'style="max-width:100px;border:1px solid #ccc;border-radius:4px;" />'
            . '</div>';

        return $imageHtml . $html;
    }
}
