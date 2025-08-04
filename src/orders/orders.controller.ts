import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrderRequestDto } from './dto/order-request.dto';
import { OrderStatus } from './order.entity';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('process')
  async processOrder(@Body() orderRequestDto: OrderRequestDto) {
    console.log(
      'Received order request from Hybris/Procurement system:',
      orderRequestDto,
    );
    const order = await this.ordersService.processOrderRequest(orderRequestDto);

    return {
      success: true,
      order: {
        id: order.id,
        orderId: order.orderId,
        status: order.status,
        totalAmount: order.totalAmount,
        hybrisOrderId: order.hybrisOrderId,
      },
      message: 'Order received and processing started',
    };
  }

  @Get(':orderId')
  getOrder(@Param('orderId') orderId: string) {
    return this.ordersService.getOrder(orderId);
  }

  @Get('by-order-id/:orderId')
  getOrderByOrderId(@Param('orderId') orderId: string) {
    return this.ordersService.getOrderByOrderId(orderId);
  }

  @Get()
  getAllOrders() {
    return this.ordersService.getAllOrders();
  }

  @Put(':orderId/status')
  updateOrderStatus(
    @Param('orderId') orderId: string,
    @Body('status') status: OrderStatus,
  ) {
    return this.ordersService.updateOrderStatus(orderId, status);
  }

  @Delete(':orderId')
  cancelOrder(
    @Param('orderId') orderId: string,
    @Body('reason') reason?: string,
  ) {
    return this.ordersService.cancelOrder(orderId, reason);
  }

  @Get(':orderId/confirmation')
  getOrderConfirmation(@Param('orderId') orderId: string) {
    const order = this.ordersService.getOrder(orderId);
    const cxml = this.ordersService.generateOrderConfirmation(order);

    return {
      orderId: order.orderId,
      cxml,
      format: 'cXML',
    };
  }

  // Endpoint for Hybris to check order status
  @Get(':orderId/status')
  getOrderStatus(@Param('orderId') orderId: string) {
    const order = this.ordersService.getOrder(orderId);
    return {
      orderId: order.orderId,
      status: order.status,
      hybrisOrderId: order.hybrisOrderId,
      totalAmount: order.totalAmount,
      lastUpdated: order.updatedAt,
    };
  }
}
