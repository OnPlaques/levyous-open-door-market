import { Apple, ShoppingBasket, Sparkles, Store, Wheat } from "lucide-react";

export function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <span className={small ? "brand-mark brand-mark--small" : "brand-mark"} aria-hidden="true">
      <span>L</span>
      <i />
    </span>
  );
}

export function StoreIllustration() {
  return (
    <div className="store-illustration" aria-label="An illustrated basket of everyday groceries">
      <div className="illustration-orbit illustration-orbit--one" />
      <div className="illustration-orbit illustration-orbit--two" />
      <div className="floating-note floating-note--fresh">
        <Apple aria-hidden="true" />
        <span>Fresh picks</span>
      </div>
      <div className="floating-note floating-note--home">
        <Sparkles aria-hidden="true" />
        <span>Home essentials</span>
      </div>
      <div className="shop-sign">
        <Store aria-hidden="true" />
        <span>Marram’s local store</span>
      </div>
      <div className="basket-wrap">
        <div className="basket-handle" />
        <Wheat className="basket-wheat" aria-hidden="true" />
        <Apple className="basket-apple" aria-hidden="true" />
        <div className="basket-leaf basket-leaf--one" />
        <div className="basket-leaf basket-leaf--two" />
        <div className="basket-body">
          <ShoppingBasket aria-hidden="true" />
          <span>Everyday good stuff</span>
        </div>
      </div>
      <span className="illustration-caption">Retail + wholesale</span>
    </div>
  );
}
