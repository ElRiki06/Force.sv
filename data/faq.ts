export const faqTopics = [
  {
    id: "pedidos",
    title: "Pedidos",
    questions: [
      {
        id: "elegir",
        question: "¿Cómo elijo mi próximo par?",
        answer:
          "Explora los estilos y favoritos, elige talla y color y añade tu par al carrito. Este prototipo no envía solicitudes ni confirma pedidos reales.",
      },
      {
        id: "solicitud",
        question: "¿Mi selección ya es un pedido?",
        answer:
          "No. El carrito se guarda únicamente en este navegador. El envío y la confirmación de solicitudes están pendientes de implementación; no se realizan cobros ni reservas.",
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
          "Consulta las medidas en centímetros a continuación. La disponibilidad del prototipo es demostrativa.",
        sizeGuide: true,
      },
      {
        id: "ajuste",
        question: "¿Cómo sé si un modelo me quedará bien?",
        answer:
          "El ajuste de cada modelo y las recomendaciones para medidas intermedias están pendientes de confirmación con FORCÉ.",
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
          "Los métodos observados son transferencia bancaria y efectivo. Las condiciones, el momento del pago y los datos bancarios están pendientes de confirmación. Este sitio demostrativo no recibe pagos.",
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
          "FORCÉ realiza envíos a todo El Salvador. Los costos, plazos y condiciones por zona están pendientes de confirmación.",
      },
      {
        id: "cambios",
        question: "¿Puedo cambiar o devolver un par?",
        answer:
          "La política de cambios y devoluciones está pendiente de confirmación. No se han verificado plazos, costos ni condiciones; consulta directamente con FORCÉ antes de realizar una compra real.",
      },
    ],
  },
] as const;
