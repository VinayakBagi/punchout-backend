import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { CartService } from './cart.service';
import { AddToCartDto, UpdateCartItemDto } from './dto/add-to-cart.dto';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post()
  createCart() {
    return this.cartService.createCart();
  }

  @Get(':cartId')
  getCart(@Param('cartId') cartId: string) {
    return this.cartService.getCart(cartId);
  }

  @Post(':cartId/items')
  addToCart(@Param('cartId') cartId: string, @Body() addToCartDto: AddToCartDto) {
    return this.cartService.addToCart(cartId, addToCartDto);
  }

  @Put(':cartId/items/:productId')
  updateCartItem(
    @Param('cartId') cartId: string,
    @Param('productId') productId: string,
    @Body() updateDto: UpdateCartItemDto
  ) {
    return this.cartService.updateCartItem(cartId, productId, updateDto);
  }

  @Delete(':cartId/items/:productId')
  removeFromCart(@Param('cartId') cartId: string, @Param('productId') productId: string) {
    return this.cartService.removeFromCart(cartId, productId);
  }

  @Delete(':cartId')
  clearCart(@Param('cartId') cartId: string) {
    return this.cartService.clearCart(cartId);
  }
}