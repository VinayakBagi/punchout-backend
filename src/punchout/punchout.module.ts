import { Module } from '@nestjs/common';
import { PunchoutController } from './punchout.controller';
import { PunchoutService } from './punchout.service';
import { CartModule } from '../cart/cart.module';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [CartModule, OrdersModule],
  controllers: [PunchoutController],
  providers: [PunchoutService],
})
export class PunchoutModule {}
