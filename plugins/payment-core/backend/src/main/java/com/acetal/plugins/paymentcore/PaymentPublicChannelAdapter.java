package com.acetal.plugins.paymentcore;

import com.acetal.platform.common.PaymentPublicChannelPort;
import com.acetal.platform.common.PaymentPublicChannelServicePort;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * 将支付核心的动态就绪渠道发现与自服务收银台能力导出为独立受管插件服务。 Exports payment-core dynamic channel discovery and
 * self-service cashier operations as a dedicated plugin service bean.
 */
@Component
public final class PaymentPublicChannelAdapter implements PaymentPublicChannelServicePort {
    private final PaymentCoreService service;

    public PaymentPublicChannelAdapter(PaymentCoreService service) {
        this.service = service;
    }

    @Override
    public PaymentPublicChannelPort.ChannelsResponse channels() {
        return service.channels();
    }

    @Override
    public PaymentPublicChannelPort.AccountOrderPage listAccountOrders(
            String actor, String providerId, String status, int page, int size) {
        return service.listAccountOrders(actor, providerId, status, page, size);
    }

    @Override
    public PaymentPublicChannelPort.AccountOrderView createAccountOrder(
            String actor,
            PaymentPublicChannelPort.CreateAccountOrderRequest input,
            String clientIp) {
        return service.createAccountOrder(actor, input, clientIp);
    }

    @Override
    public PaymentPublicChannelPort.AccountOrderView queryAccountOrder(
            String actor, UUID orderId) {
        return service.queryAccountOrder(actor, orderId);
    }

    @Override
    public PaymentPublicChannelPort.AccountOrderView closeAccountOrder(
            String actor, UUID orderId) {
        return service.closeAccountOrder(actor, orderId);
    }
}
