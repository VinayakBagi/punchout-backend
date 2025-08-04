import { Injectable, NotFoundException } from '@nestjs/common';
import { Cart, CartItem } from './cart-item.entity';
import { AddToCartDto, UpdateCartItemDto } from './dto/add-to-cart.dto';
import { ProductsService } from '../products/products.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class CartService {
  private carts: Map<string, Cart> = new Map();

  constructor(private readonly productsService: ProductsService) {}

  createCart(): Cart {
    const cart: Cart = {
      id: uuidv4(),
      items: [],
      totalAmount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.carts.set(cart.id, cart);
    return cart;
  }

  getCart(cartId: string): Cart {
    const cart = this.carts.get(cartId);
    if (!cart) {
      throw new NotFoundException('Cart not found');
    }
    return cart;
  }

  addToCart(cartId: string, addToCartDto: AddToCartDto): Cart {
    const cart = this.getCart(cartId);
    const product = this.productsService.findOne(addToCartDto.productId);
    
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const existingItemIndex = cart.items.findIndex(
      item => item.productId === addToCartDto.productId
    );

    if (existingItemIndex > -1) {
      cart.items[existingItemIndex].quantity += addToCartDto.quantity;
    } else {
      const cartItem: CartItem = {
        productId: product.id,
        quantity: addToCartDto.quantity,
        price: product.price,
        name: product.name,
        sku: product.sku,
      };
      cart.items.push(cartItem);
    }

    this.updateCartTotal(cart);
    cart.updatedAt = new Date();
    
    return cart;
  }

  updateCartItem(cartId: string, productId: string, updateDto: UpdateCartItemDto): Cart {
    const cart = this.getCart(cartId);
    const itemIndex = cart.items.findIndex(item => item.productId === productId);
    
    if (itemIndex === -1) {
      throw new NotFoundException('Item not found in cart');
    }

    if (updateDto.quantity === 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      cart.items[itemIndex].quantity = updateDto.quantity;
    }

    this.updateCartTotal(cart);
    cart.updatedAt = new Date();
    
    return cart;
  }

  removeFromCart(cartId: string, productId: string): Cart {
    const cart = this.getCart(cartId);
    cart.items = cart.items.filter(item => item.productId !== productId);
    
    this.updateCartTotal(cart);
    cart.updatedAt = new Date();
    
    return cart;
  }

  clearCart(cartId: string): Cart {
    const cart = this.getCart(cartId);
    cart.items = [];
    cart.totalAmount = 0;
    cart.updatedAt = new Date();
    
    return cart;
  }

  private updateCartTotal(cart: Cart): void {
    cart.totalAmount = cart.items.reduce(
      (total, item) => total + (item.price * item.quantity),
      0
    );
  }
}