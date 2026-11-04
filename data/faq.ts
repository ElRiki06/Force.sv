export const faqTopics = [
  {
    id: "pedidos",
    title: "Pedidos",
    questions: [
      {
        id: "elegir",
        question: "¿Cómo elijo mi próximo par?",
        answer:
          "Explora nuestra colección, elige tu talla y color, y añade tu par a la bolsa para iniciar tu solicitud de pedido.",
      },
      {
        id: "solicitud",
        question: "¿Mi selección ya es un pedido?",
        answer:
          "Al añadir al carrito guardamos tu selección en tu cuenta. Tu pedido se formaliza una vez que completes los datos de entrega y confirmes la solicitud.",
      },
    ],
  },
  {
    id: "tallas",
    title: "Tallas",
    questions: [
      {
        id: "guia",
        question: "¿Cuál es la guía de tallas?",
        answer:
          "Consulta nuestra guía de tallas en centímetros para asegurar el calce ideal en tu par.",
        sizeGuide: true,
      },
      {
        id: "ajuste",
        question: "¿Cómo sé si un modelo me quedará bien?",
        answer:
          "Nuestros modelos cuentan con horma estándar. Si estás entre dos tallas o deseas asesoría sobre el empeine, nuestro equipo te orientará con gusto.",
      },
    ],
  },
  {
    id: "pagos",
    title: "Pagos",
    questions: [
      {
        id: "metodos",
        question: "¿Qué métodos de pago hay?",
        answer:
          "Aceptamos transferencia bancaria y pago en efectivo al momento de la entrega. Tras registrar tu pedido, te contactaremos para confirmar datos y condiciones.",
      },
    ],
  },
  {
    id: "envios",
    title: "Envíos y cambios",
    questions: [
      {
        id: "cobertura",
        question: "¿A dónde hacen envíos?",
        answer:
          "FORCÉ realiza envíos a todo El Salvador. El plazo de entrega promedio es de 2 a 4 días hábiles una vez confirmada la orden.",
      },
      {
        id: "cambios",
        question: "¿Puedo cambiar o devolver un par?",
        answer:
          "Admitimos cambios de talla dentro de los primeros 7 días hábiles posteriores a la entrega, siempre que el calzado se conserve sin uso y en su empaque original.",
      },
    ],
  },
] as const;
