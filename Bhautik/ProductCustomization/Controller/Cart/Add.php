<?php
declare(strict_types=1);

namespace Bhautik\ProductCustomization\Controller\Cart;

use Bhautik\ProductCustomization\Helper\DesignStorage;
use Magento\Catalog\Api\ProductRepositoryInterface;
use Magento\Checkout\Model\Cart as CustomerCart;
use Magento\Framework\App\Action\HttpPostActionInterface;
use Magento\Framework\App\CsrfAwareActionInterface;
use Magento\Framework\App\Request\InvalidRequestException;
use Magento\Framework\App\RequestInterface;
use Magento\Framework\Controller\Result\JsonFactory;
use Magento\Framework\Exception\LocalizedException;
use Magento\Framework\Exception\NoSuchEntityException;
use Magento\Framework\Serialize\Serializer\Json;
use Psr\Log\LoggerInterface;

/**
 * Add customized product to cart (AJAX from designer).
 * Mirrors Designnbuy_W2p: preview PNG in buy request, design saved to media.
 */
class Add extends \Magento\Checkout\Controller\Cart implements HttpPostActionInterface, CsrfAwareActionInterface
{
    public function __construct(
        \Magento\Framework\App\Action\Context $context,
        \Magento\Framework\App\Config\ScopeConfigInterface $scopeConfig,
        \Magento\Checkout\Model\Session $checkoutSession,
        \Magento\Store\Model\StoreManagerInterface $storeManager,
        \Magento\Framework\Data\Form\FormKey\Validator $formKeyValidator,
        CustomerCart $cart,
        private readonly ProductRepositoryInterface $productRepository,
        private readonly JsonFactory $resultJsonFactory,
        private readonly DesignStorage $designStorage,
        private readonly Json $json,
        private readonly LoggerInterface $logger
    ) {
        parent::__construct($context, $scopeConfig, $checkoutSession, $storeManager, $formKeyValidator, $cart);
    }

    public function execute()
    {
        $resultJson = $this->resultJsonFactory->create();

        if (!$this->getRequest()->isPost()) {
            return $resultJson->setData([
                'success' => false,
                'message' => (string)__('Invalid request.')
            ]);
        }

        $productId = (int)$this->getRequest()->getParam('product');
        $qty = (float)($this->getRequest()->getParam('qty') ?: 1);

        if (!$productId) {
            return $resultJson->setData([
                'success' => false,
                'message' => (string)__('Product ID is required.')
            ]);
        }

        try {
            $storeId = (int)$this->_storeManager->getStore()->getId();
            $product = $this->productRepository->getById($productId, false, $storeId);

            $designJson = (string)$this->getRequest()->getParam('design_json', '');
            $previewData = (string)$this->getRequest()->getParam('design_preview', '');

            $params = ['qty' => $qty, 'bhautik_customized' => 1];

            if ($previewData !== '') {
                $saved = $this->designStorage->saveDesign($productId, $previewData, $designJson);
                $params['png'] = $saved['png'];
                $params['current_time'] = $saved['current_time'];
                $params['design_file'] = $saved['design_file'];
            }

            $options = $this->getRequest()->getParam('options', []);
            if (is_array($options) && !empty($options)) {
                $params['options'] = $options;
            }

            if (!empty($params['png'])) {
                $additionalOptions = [
                    [
                        'label' => (string)__('Custom Design'),
                        'value' => (string)__('Personalized artwork included'),
                    ],
                    [
                        'label' => (string)__('Design Preview'),
                        'value' => '<img src="' . $params['png'] . '" alt="Design" width="120" style="max-width:120px;border:1px solid #e5e7eb;border-radius:4px;"/>',
                    ],
                ];
                $product->addCustomOption('additional_options', $this->json->serialize($additionalOptions));
            }

            $this->cart->addProduct($product, $params);
            $this->cart->save();

            $this->_eventManager->dispatch(
                'checkout_cart_add_product_complete',
                ['product' => $product, 'request' => $this->getRequest(), 'response' => $this->getResponse()]
            );

            return $resultJson->setData([
                'success' => true,
                'message' => (string)__('You added %1 to your shopping cart.', $product->getName())
            ]);
        } catch (NoSuchEntityException) {
            return $resultJson->setData([
                'success' => false,
                'message' => (string)__('Product not found.')
            ]);
        } catch (LocalizedException $e) {
            return $resultJson->setData([
                'success' => false,
                'message' => $e->getMessage()
            ]);
        } catch (\Exception $e) {
            $this->logger->critical($e);
            return $resultJson->setData([
                'success' => false,
                'message' => (string)__('We can\'t add this item to your shopping cart right now.')
            ]);
        }
    }

    public function createCsrfValidationException(RequestInterface $request): ?InvalidRequestException
    {
        return null;
    }

    public function validateForCsrf(RequestInterface $request): ?bool
    {
        return true;
    }
}
