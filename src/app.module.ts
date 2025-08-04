import { Module } from '@nestjs/common';
import { ProductsModule } from './products/products.module';
import { CartModule } from './cart/cart.module';
import { PunchoutModule } from './punchout/punchout.module';
import { OrdersModule } from './orders/orders.module';

@Module({
  imports: [ProductsModule, CartModule, PunchoutModule, OrdersModule],
})
export class AppModule {}
