// src/orders/orders.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Order, OrderItem, OrderStatus, Address } from './order.entity';
import { OrderRequestDto } from './dto/order-request.dto';
import { ProductsService } from '../products/products.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class OrdersService {
  private orders: Map<string, Order> = new Map();
  private orderTimers: Map<string, NodeJS.Timeout[]> = new Map(); // Track timers for cancellation

  constructor(private readonly productsService: ProductsService) {}

  async processOrderRequest(orderRequestDto: OrderRequestDto): Promise<Order> {
    console.log('Processing order request:', orderRequestDto);

    // Validate products and calculate totals
    const orderItems: OrderItem[] = [];
    let totalAmount = 0;

    for (const itemDto of orderRequestDto.items) {
      const product = this.productsService.findOne(
        this.findProductIdBySku(itemDto.sku),
      );

      if (!product) {
        throw new BadRequestException(
          `Product with SKU ${itemDto.sku} not found`,
        );
      }

      if (!product.inStock) {
        throw new BadRequestException(
          `Product ${product.name} is out of stock`,
        );
      }

      // Validate pricing (in production, you might have dynamic pricing)
      if (Math.abs(itemDto.unitPrice - product.price) > 0.01) {
        throw new BadRequestException(
          `Price mismatch for ${product.name}. Expected: ${product.price}, Received: ${itemDto.unitPrice}`,
        );
      }

      const orderItem: OrderItem = {
        productId: product.id,
        sku: product.sku,
        name: product.name,
        quantity: itemDto.quantity,
        unitPrice: product.price,
        totalPrice: product.price * itemDto.quantity,
      };

      orderItems.push(orderItem);
      totalAmount += orderItem.totalPrice;
    }

    // Create order
    const order: Order = {
      id: uuidv4(),
      orderId: this.generateOrderId(),
      buyerCookie: orderRequestDto.buyerCookie,
      items: orderItems,
      totalAmount,
      status: OrderStatus.RECEIVED,
      shippingAddress: orderRequestDto.shippingAddress,
      billingAddress: orderRequestDto.billingAddress,
      paymentMethod: orderRequestDto.paymentMethod,
      createdAt: new Date(),
      updatedAt: new Date(),
      hybrisOrderId: `HYB_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };

    this.orders.set(order.id, order);

    // Simulate order processing workflow
    this.processOrderWorkflow(order.id);

    return order;
  }

  getOrder(orderId: string): Order {
    const order = this.orders.get(orderId);
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  getOrderByOrderId(orderId: string): Order {
    for (const order of this.orders.values()) {
      if (order.orderId === orderId) {
        return order;
      }
    }
    throw new NotFoundException('Order not found');
  }

  getAllOrders(): Order[] {
    return Array.from(this.orders.values()).sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  updateOrderStatus(orderId: string, status: OrderStatus): Order {
    const order = this.getOrder(orderId);

    // Don't update status if order is already cancelled
    if (order.status === OrderStatus.CANCELLED) {
      console.log(`Cannot update status for cancelled order ${orderId}`);
      return order;
    }

    order.status = status;
    order.updatedAt = new Date();
    console.log(`Order ${orderId} status updated to ${status}`);
    return order;
  }

  cancelOrder(orderId: string, reason?: string): Order {
    const order = this.getOrder(orderId);

    // Clear any pending timers for this order
    this.clearOrderTimers(orderId);

    order.status = OrderStatus.CANCELLED;
    order.updatedAt = new Date();

    console.log(
      `Order ${orderId} cancelled. Reason: ${reason || 'No reason provided'}`,
    );
    return order;
  }

  private findProductIdBySku(sku: string): string {
    const products = this.productsService.findAll();
    const product = products.find((p) => p.sku === sku);
    return product?.id || '';
  }

  private generateOrderId(): string {
    return `ORD_${Date.now()}_${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
  }

  private async processOrderWorkflow(orderId: string) {
    const timers: NodeJS.Timeout[] = [];

    // Simulate the workflow from the diagram
    const timer1 = setTimeout(() => {
      try {
        const order = this.getOrder(orderId);
        if (order.status !== OrderStatus.CANCELLED) {
          this.updateOrderStatus(orderId, OrderStatus.PROCESSING);
        }
      } catch (error) {
        console.error(
          `Error updating order ${orderId} to PROCESSING:`,
          error.message,
        );
      }
    }, 2000);

    const timer2 = setTimeout(() => {
      try {
        const order = this.getOrder(orderId);
        if (order.status !== OrderStatus.CANCELLED) {
          this.updateOrderStatus(orderId, OrderStatus.CONFIRMED);
        }
      } catch (error) {
        console.error(
          `Error updating order ${orderId} to CONFIRMED:`,
          error.message,
        );
      }
    }, 5000);

    const timer3 = setTimeout(() => {
      try {
        const order = this.getOrder(orderId);
        if (order.status !== OrderStatus.CANCELLED) {
          this.updateOrderStatus(orderId, OrderStatus.SHIPPED);
          // Clean up timers after final status
          this.clearOrderTimers(orderId);
        }
      } catch (error) {
        console.error(
          `Error updating order ${orderId} to SHIPPED:`,
          error.message,
        );
      }
    }, 10000);

    // Store timers so they can be cancelled if needed
    timers.push(timer1, timer2, timer3);
    this.orderTimers.set(orderId, timers);

    console.log(`Started workflow timers for order ${orderId}`);
  }

  private clearOrderTimers(orderId: string) {
    const timers = this.orderTimers.get(orderId);
    if (timers) {
      timers.forEach((timer) => {
        clearTimeout(timer);
      });
      this.orderTimers.delete(orderId);
      console.log(`Cleared ${timers.length} timers for order ${orderId}`);
    }
  }

  // Generate cXML Order Confirmation for Hybris
  generateOrderConfirmation(order: Order): string {
    const items = order.items
      .map(
        (item) => `
      <ItemOut quantity="${item.quantity}">
        <ItemID>
          <SupplierPartID>${item.sku}</SupplierPartID>
        </ItemID>
        <ItemDetail>
          <UnitPrice>
            <Money currency="USD">${item.unitPrice}</Money>
          </UnitPrice>
          <Description xml:lang="en">${item.name}</Description>
        </ItemDetail>
      </ItemOut>
    `,
      )
      .join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
    <cXML version="1.2.014">
      <Header>
        <From>
          <Credential domain="NetworkID">
            <Identity>supplier_network_id</Identity>
          </Credential>
        </From>
        <To>
          <Credential domain="NetworkID">
            <Identity>buyer_network_id</Identity>
          </Credential>
        </To>
        <Sender>
          <Credential domain="NetworkID">
            <Identity>supplier_network_id</Identity>
          </Credential>
          <UserAgent>Ecommerce B2B POC</UserAgent>
        </Sender>
      </Header>
      <Response>
        <Status code="200" text="success"/>
        <OrderResponse>
          <OrderResponseHeader orderID="${order.orderId}" orderDate="${order.createdAt.toISOString()}">
            <Total>
              <Money currency="USD">${order.totalAmount}</Money>
            </Total>
          </OrderResponseHeader>
          ${items}
        </OrderResponse>
      </Response>
    </cXML>`;
  }

  // Method to get order statistics for dashboard
  getOrderStatistics() {
    const orders = this.getAllOrders();
    const stats = {
      total: orders.length,
      received: orders.filter((o) => o.status === OrderStatus.RECEIVED).length,
      processing: orders.filter((o) => o.status === OrderStatus.PROCESSING)
        .length,
      confirmed: orders.filter((o) => o.status === OrderStatus.CONFIRMED)
        .length,
      shipped: orders.filter((o) => o.status === OrderStatus.SHIPPED).length,
      delivered: orders.filter((o) => o.status === OrderStatus.DELIVERED)
        .length,
      cancelled: orders.filter((o) => o.status === OrderStatus.CANCELLED)
        .length,
      error: orders.filter((o) => o.status === OrderStatus.ERROR).length,
      totalValue: orders.reduce((sum, order) => sum + order.totalAmount, 0),
    };

    return stats;
  }

  // Method to manually update order status (for testing/admin)
  manualStatusUpdate(
    orderId: string,
    newStatus: OrderStatus,
    reason?: string,
  ): Order {
    const order = this.getOrder(orderId);

    // If moving to cancelled, clear timers
    if (newStatus === OrderStatus.CANCELLED) {
      this.clearOrderTimers(orderId);
    }

    order.status = newStatus;
    order.updatedAt = new Date();

    console.log(
      `Manual status update for order ${orderId}: ${newStatus}. Reason: ${reason || 'No reason provided'}`,
    );
    return order;
  }

  // Clean up resources when service is destroyed
  onModuleDestroy() {
    // Clear all pending timers
    for (const [orderId, timers] of this.orderTimers.entries()) {
      timers.forEach((timer) => clearTimeout(timer));
      console.log(
        `Cleaned up timers for order ${orderId} during service shutdown`,
      );
    }
    this.orderTimers.clear();
  }
}
