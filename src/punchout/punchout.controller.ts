import { Controller, Post, Get, Body, Param, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { PunchoutService } from './punchout.service';
import { PunchoutSetupDto, PunchoutOrderDto } from './dto/punchout.dto';
import { OrdersService } from '../orders/orders.service';

@Controller('punchout')
export class PunchoutController {
  constructor(
    private readonly punchoutService: PunchoutService,
    private readonly ordersService: OrdersService,
  ) {}

  @Post('setup')
  setupPunchout(@Body() setupDto: PunchoutSetupDto) {
    console.log('Punchout setup request:', setupDto);
    return this.punchoutService.setupPunchout(setupDto);
  }

  @Get('session/:sessionId')
  getPunchoutSession(@Param('sessionId') sessionId: string) {
    return this.punchoutService.getPunchoutSession(sessionId);
  }

  @Post('complete')
  completePunchout(@Body() orderDto: PunchoutOrderDto) {
    const result = this.punchoutService.completePunchout(orderDto);

    // Return JSON with order creation info
    return {
      success: true,
      returnURL: result.returnURL,
      cxmlOrder: result.cxmlOrder,
      cartId: orderDto.cartId,
      message: 'Punchout completed successfully',
    };
  }

  @Get('complete-redirect')
  async completePunchoutRedirectGet(
    @Query('cartId') cartId: string,
    @Query('buyerCookie') buyerCookie: string,
    @Res() res: Response,
  ) {
    try {
      const orderDto = { cartId, buyerCookie };
      console.log('Completing punchout with:', orderDto);

      const result = this.punchoutService.completePunchout(orderDto);

      // Auto-create order from punchout cart (simulates procurement system behavior)
      const createdOrder = await this.createOrderFromPunchout(
        cartId,
        buyerCookie,
      );

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Returning to Procurement System</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; }
            .success { background: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 4px; margin: 10px 0; }
            .btn { background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block; margin: 10px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <h2>🎉 Punchout Complete</h2>
            <div class="success">
              <p><strong>✅ cXML sent to procurement system</strong></p>
              <p><strong>✅ Order automatically created: ${createdOrder ? createdOrder.orderId : 'Failed'}</strong></p>
            </div>
            <p>Your cart has been successfully returned to the procurement system and an order has been created in the supplier system.</p>
            
            <div style="margin: 20px 0;">
              <a href="http://localhost:4200/orders" class="btn">View Order Management</a>
              <a href="http://localhost:4200" class="btn" style="background: #6c757d;">Start New Session</a>
            </div>

            <form method="get" action="${result.returnURL}" style="display: none;">
              <input type="hidden" name="cxml-urlencoded" value="${encodeURIComponent(result.cxmlOrder)}" />
              <input type="hidden" name="buyerCookie" value="${buyerCookie}" />
              <input type="hidden" name="status" value="success" />
              <input type="hidden" name="orderId" value="${createdOrder ? createdOrder.orderId : ''}" />
              <input type="hidden" name="orderCreated" value="true" />
            </form>
            
            <p style="margin-top: 30px;">
              <small>In a real environment, this would redirect back to your procurement system...</small><br>
              <a href="http://localhost:4200/punchout-return?cxml-urlencoded=${encodeURIComponent(result.cxmlOrder)}&orderId=${createdOrder ? createdOrder.orderId : ''}&orderCreated=true">
                🔗 View Procurement System Response
              </a>
            </p>
          </div>
        </body>
        </html>
      `;

      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    } catch (error) {
      console.error('Punchout completion error:', error);
      res.status(400).json({
        message: error.message,
        error: 'Bad Request',
        statusCode: 400,
      });
    }
  }

  private async createOrderFromPunchout(cartId: string, buyerCookie: string) {
    try {
      // Get cart and session data
      const { cart, session } =
        this.punchoutService.getCartForOrderCreation(cartId);

      if (!cart || cart.items.length === 0) {
        console.warn('No items in cart for order creation');
        return null;
      }

      // Convert cart to order format
      const orderRequest = {
        buyerCookie: buyerCookie,
        items: cart.items.map((item) => ({
          sku: item.sku,
          quantity: item.quantity,
          unitPrice: item.price,
        })),
        shippingAddress: {
          name: 'Punchout Customer',
          street: '123 Procurement Ave',
          city: 'Business City',
          state: 'NY',
          postalCode: '10001',
          country: 'US',
          email: 'punchout@company.com',
          phone: '+1-555-0199',
        },
        paymentMethod: 'Corporate Purchase Order',
      };

      // Create order
      const order = await this.ordersService.processOrderRequest(orderRequest);

      // Clean up punchout session
      if (session) {
        this.punchoutService.cleanupSession(session['sessionId']);
      }

      console.log(
        `✅ Auto-created order ${order.orderId} from punchout cart ${cartId}`,
      );
      return order;
    } catch (error) {
      console.error('❌ Failed to auto-create order from punchout:', error);
      return null;
    }
  }
}
