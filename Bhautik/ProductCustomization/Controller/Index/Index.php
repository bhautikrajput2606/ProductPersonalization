<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Controller\Index;

use Bhautik\ProductCustomization\Helper\Data as ConfigHelper;
use Magento\Catalog\Api\ProductRepositoryInterface;
use Magento\Framework\App\Action\HttpGetActionInterface;
use Magento\Framework\Controller\Result\RedirectFactory;
use Magento\Framework\Controller\ResultInterface;
use Magento\Framework\Exception\NoSuchEntityException;
use Magento\Framework\View\Result\PageFactory;
use Magento\Store\Model\StoreManagerInterface;

class Index implements HttpGetActionInterface
{
    public function __construct(
        private readonly PageFactory $pageFactory,
        private readonly RedirectFactory $redirectFactory,
        private readonly ConfigHelper $configHelper,
        private readonly ProductRepositoryInterface $productRepository,
        private readonly StoreManagerInterface $storeManager,
        private readonly \Magento\Framework\App\RequestInterface $request
    ) {
    }

    public function execute(): ResultInterface
    {
        if (!$this->configHelper->isEnabled()) {
            return $this->redirectFactory->create()->setPath('/');
        }

        $productId = (int)$this->request->getParam('id');
        if (!$productId) {
            return $this->redirectFactory->create()->setPath('/');
        }

        try {
            $storeId = (int)$this->storeManager->getStore()->getId();
            $this->productRepository->getById($productId, false, $storeId);
        } catch (NoSuchEntityException) {
            return $this->redirectFactory->create()->setPath('/');
        }

        $page = $this->pageFactory->create();
        $page->getConfig()->getTitle()->set(__('Product Designer'));
        return $page;
    }
}
