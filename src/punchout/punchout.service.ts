import { Injectable, BadRequestException } from '@nestjs/common';
import { CartService } from '../cart/cart.service';
import { PunchoutSetupDto, PunchoutOrderDto } from './dto/punchout.dto';

@Injectable()
export class PunchoutService {
  private punchoutSessions: Map<string, any> = new Map();

  constructor(private readonly cartService: CartService) {}

  setupPunchout(setupDto: PunchoutSetupDto) {
    const sessionId = this.generateSessionId();
    const cart = this.cartService.createCart();

    const session = {
      sessionId,
      cartId: cart.id,
      buyerCookie: setupDto.buyerCookie,
      returnURL: setupDto.returnURL,
      operation: setupDto.operation || 'create',
      createdAt: new Date(),
    };

    this.punchoutSessions.set(sessionId, session);

    return {
      sessionId,
      cartId: cart.id,
      catalogURL: `http://localhost:4200/catalog?sessionId=${sessionId}`,
      success: true,
    };
  }

  getPunchoutSession(sessionId: string) {
    const session = this.punchoutSessions.get(sessionId);
    if (!session) {
      throw new BadRequestException('Invalid punchout session');
    }
    return session;
  }

  completePunchout(orderDto: PunchoutOrderDto) {
    const cart = this.cartService.getCart(orderDto.cartId);

    // Find session by cartId
    let session = null;
    for (const [sessionId, sessionData] of this.punchoutSessions.entries()) {
      if (sessionData.cartId === orderDto.cartId) {
        session = sessionData;
        break;
      }
    }

    if (!session) {
      throw new BadRequestException('Punchout session not found');
    }

    // Generate cXML order response
    const cxmlOrder = this.generateCXMLOrder(cart, session);

    // Don't clean up session yet - we need it for order creation
    // this.punchoutSessions.delete(session.sessionId);

    return {
      returnURL: session['returnURL'],
      cxmlOrder,
      success: true,
      cart: cart, // Include cart data for order creation
      session: session, // Include session data
    };
  }

  // Get cart and session data for order creation
  getCartForOrderCreation(cartId: string) {
    const cart = this.cartService.getCart(cartId);

    // Find session
    let session = null;
    for (const [sessionId, sessionData] of this.punchoutSessions.entries()) {
      if (sessionData.cartId === cartId) {
        session = sessionData;
        break;
      }
    }

    return {
      cart,
      session,
    };
  }

  // Clean up session after order is created
  cleanupSession(sessionId: string) {
    this.punchoutSessions.delete(sessionId);
    console.log(`Cleaned up punchout session: ${sessionId}`);
  }

  private generateSessionId(): string {
    return 'PS_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  private generateCXMLOrder(cart: any, session: any): string {
    const items = cart.items
      .map(
        (item) => `
      <ItemOut quantity="${item.quantity}">
        <ItemID>
          <SupplierPartID>${item.sku}</SupplierPartID>
        </ItemID>
        <ItemDetail>
          <UnitPrice>
            <Money currency="USD">${item.price}</Money>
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
          <UserAgent>Ecommerce Punchout POC</UserAgent>
        </Sender>
      </Header>
      <Message>
        <PunchOutOrderMessage>
          <BuyerCookie>${session.buyerCookie}</BuyerCookie>
          <PunchOutOrderMessageHeader operationAllowed="create">
            <Total>
              <Money currency="USD">${cart.totalAmount}</Money>
            </Total>
          </PunchOutOrderMessageHeader>
          ${items}
        </PunchOutOrderMessage>
      </Message>
    </cXML>`;
  }
}
