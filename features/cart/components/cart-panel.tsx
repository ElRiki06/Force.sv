import Link from "next/link";
import { AnimatedPanel } from "@/components/ui/animated-panel";
import { NavIcon } from "@/components/ui/nav-icon";
import { useCartStore, selectCartQuantity } from "@/stores/cart-store";

export function CartPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const quantity = useCartStore(selectCartQuantity);
  return (
    <AnimatedPanel
      id="force-cart"
      open={open}
      onClose={onClose}
      title="Tu carrito"
      placement="cart"
    >
      <p className="cart-panel-count">{quantity} productos</p>
      <div className="cart-empty">
        <span className="empty-bag">
          <NavIcon name="bag" />
        </span>
        <h3>
          Tu próximo paso <br />
          empieza aquí.
        </h3>
        <p>
          Tu carrito está vacío. Descubre la colección y encuentra algo que
          hable de ti.
        </p>
        <Link
          className="panel-cta"
          href="/catalogo"
          prefetch={false}
          onClick={onClose}
        >
          Explorar colección
        </Link>
      </div>
      <p className="cart-demo-note">
        Prototipo de FORCÉ. No se procesan pedidos reales.
      </p>
    </AnimatedPanel>
  );
}
