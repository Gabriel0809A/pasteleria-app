# Pastelería App (`pasteleria-app`)

Aplicación móvil multiplataforma de e-commerce y gestión para pastelería artesanal, desarrollada con **Expo (React Native)**, **TypeScript** y **Supabase**. Permite operar con dos roles dentro de la misma aplicación: **Cliente** (explorar catálogo, favoritos, carrito persistente y pedidos) y **Vendedor / Repostero** (publicar y gestionar productos, además de atender pedidos recibidos).

---

## Resumen para reclutadores

- **Problema que resuelve:** Centraliza la venta de productos de pastelería en una experiencia móvil unificada: los clientes descubren postres, eligen presentaciones por peso, guardan favoritos y gestionan sus pedidos, mientras que los vendedores administran su catálogo y pedidos desde la misma app.
- **Stack principal:** React Native `0.86`, Expo `~57`, TypeScript, Supabase (Auth + PostgreSQL), AsyncStorage y Google Sign-In.
- **Mi rol:** Desarrollo end-to-end (frontend móvil en React Native/TypeScript, diseño de interfaz, integración de autenticación y persistencia con Supabase, y modelado del esquema SQL).
- **Estado actual:** **Activo y con base de datos operativa** en Supabase (esquema SQL con tablas relacionales, trigger automático de creación de perfiles y datos semilla en `supabase/schema.sql`).

---

## Capturas de pantalla

### Vista Cliente

| Pantalla principal (1) | Pantalla principal (2) | Favoritos |
| :---: | :---: | :---: |
| ![Pantalla principal usuario 1](./screenshots/Pantalla_principal_1_usuario.jpeg) | ![Pantalla principal usuario 2](./screenshots/Pantalla_principal_2_usuario.jpeg) | ![Favoritos](./screenshots/Favoritos.jpeg) |

| Pedidos usuario (1) | Pedidos usuario (2) | Perfil usuario |
| :---: | :---: | :---: |
| ![Pedidos usuario 1](./screenshots/Pedidos_usuario_1.jpeg) | ![Pedidos usuario 2](./screenshots/Pedidos_usuario_2.jpeg) | ![Perfil usuario](./screenshots/Perfil_usuario.jpeg) |

### Vista Vendedor

| Productos vendedor | Detalle de producto vendedor | Pedidos recibidos vendedor | Perfil vendedor |
| :---: | :---: | :---: | :---: |
| ![Productos vendedor](./screenshots/Productos_vendedor.jpeg) | ![Producto vendedor](./screenshots/Producto_vendedor.jpeg) | ![Pedidos recibidos vendedor](./screenshots/Pedidos_recibidos_vendedor.jpeg) | ![Perfil vendedor](./screenshots/Perfil_vendedor.jpeg) |

---

## Arquitectura

La aplicación sigue un flujo directo cliente-servidor entre la app móvil en **Expo / React Native** y **Supabase** (Auth + PostgreSQL):

1. **Autenticación y sesión persistente:** `App.tsx` restaura la sesión mediante `supabase.auth.getSession()` respaldado por `AsyncStorage` y escucha cambios con `onAuthStateChange`. Soporta inicio de sesión y registro por correo/contraseña y Google Sign-In (`@react-native-google-signin/google-signin`).
2. **Navegación por estado y rol:** El enrutamiento principal alterna entre `Welcome`, `Home` y `ProductDetail`, además del modal de carrito (`CartModal`). Dentro de `HomeScreen`, `BottomTabNav` renderiza pestañas distintas según `userProfile.role`:
   - **Cliente:** `Inicio`, `Explorar`, `Favoritos`, `Pedidos`, `Perfil`.
   - **Vendedor:** `Mis Productos`, `Nuevo Producto`, `Pedidos`, `Perfil`.
3. **Persistencia de carrito y favoritos:**
   - Los favoritos se actualizan de forma optimista en la UI y se sincronizan con la tabla `favorites`.
   - El carrito se persiste como una orden en borrador (`status = 'carrito'`) en `orders` y sus ítems en `order_items`.
4. **Catálogo y multimedia:** Los productos almacenan galería de imágenes/video (`gallery_urls` en JSONB) y opciones de peso con multiplicador de precio (`weights` en JSONB). La app utiliza `expo-video` para reproducción multimedia y `expo-image-picker` para selección de imágenes.

### Diagrama Entidad-Relación (Supabase / PostgreSQL)

![Diagrama de arquitectura](./screenshots/diagrama-arquitectura.jpg)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "trigger handle_new_user"
    PROFILES ||--o{ SELLERS : "profile_id"
    SELLERS ||--o{ PRODUCTS : "seller_id"
    CATEGORIES ||--o{ PRODUCTS : "category_id"
    PROFILES ||--o{ FAVORITES : "user_id"
    PRODUCTS ||--o{ FAVORITES : "product_id"
    PROFILES ||--o{ ORDERS : "user_id"
    ORDERS ||--o{ ORDER_ITEMS : "order_id"
    PRODUCTS ||--o{ ORDER_ITEMS : "product_id"

    PROFILES {
        uuid id PK
        text first_name
        text last_name
        text email UK
        text phone
        text address
        text avatar_url
        text role "cliente | vendedor"
    }
    CATEGORIES {
        uuid id PK
        text name
        text slug UK
        text icon_name
        int sort_order
    }
    SELLERS {
        uuid id PK
        uuid profile_id FK
        text name
        text role
        numeric rating
    }
    PRODUCTS {
        uuid id PK
        uuid seller_id FK
        uuid category_id FK
        text name
        numeric price_base
        int discount_percentage
        jsonb gallery_urls
        jsonb weights
    }
    FAVORITES {
        uuid id PK
        uuid user_id FK
        uuid product_id FK
    }
    ORDERS {
        uuid id PK
        uuid user_id FK
        numeric total_price
        text status "carrito | pendiente | preparando | completado | cancelado"
        text delivery_address
        text phone
    }
    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        int quantity
        text selected_weight
        numeric unit_price
    }
```

### Estructura de carpetas

```text
pasteleria-app/
├── App.tsx                        # Punto de entrada, sesión, carrito, favoritos y router principal
├── app.json                       # Configuración de Expo (nombre, package Android, plugin expo-video)
├── package.json                   # Dependencias y scripts
├── screenshots/                   # Capturas de pantalla de la app (cliente y vendedor)
├── supabase/
│   ├── schema.sql                 # Esquema relacional, trigger on_auth_user_created y datos semilla
│   └── seed.sql                   # Datos semilla adicionales
└── src/
    ├── constants/
    │   └── colors.ts              # Paleta de colores de la interfaz
    ├── lib/
    │   └── supabase.ts            # Cliente Supabase configurado con AsyncStorage
    ├── types/
    │   └── index.ts               # Tipos TypeScript (UserProfile, Product, CartItem, NavigationTab)
    ├── components/
    │   ├── auth/                  # LoginModal, RegisterModal, GoogleAuthButton
    │   ├── common/                # SuccessModal
    │   ├── home/                  # ExploreCtaBanner
    │   ├── layout/                # Header, BottomTabNav
    │   ├── marketing/             # OfferBanner
    │   ├── products/              # ProductCard, CategoryList, WeightSelector, CartModal
    │   └── profile/               # ProfileForm, RoleSelector, AddressManager, SellerCard, SellerAddProductModal
    └── screens/
        ├── WelcomeScreen.tsx
        ├── HomeScreen.tsx
        ├── ExploreScreen.tsx
        ├── ProductDetailScreen.tsx
        ├── WishlistScreen.tsx
        ├── ClientOrdersScreen.tsx
        ├── ProfileScreen.tsx
        └── seller/
            ├── SellerProductsScreen.tsx
            ├── SellerAddProductScreen.tsx
            └── SellerOrdersScreen.tsx
```

---

## Tecnologías y dependencias principales

- **Core:** `expo` (`~57.0.11`), `react` (`19.2.3`), `react-native` (`0.86.2`), `typescript` (`^7.0.2`).
- **Backend / Datos / Auth:** `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `@react-native-google-signin/google-signin`.
- **UI y Multimedia:** `@expo/vector-icons`, `expo-linear-gradient`, `expo-video`, `expo-image-picker`, `react-native-safe-area-context`, `react-native-screens`, `react-native-svg`, `react-native-keyboard-aware-scroll-view`.

---

## Configuración local

### 1. Requisitos previos
- Node.js y npm.
- Un proyecto activo en **Supabase**.
- Opcional: credenciales de **Google OAuth (Web Client ID)** si vas a probar Google Sign-In.

### 2. Instalación

```bash
npm install
```

### 3. Variables de entorno

Crea un archivo `.env` en la raíz del proyecto con los siguientes nombres de variable (reemplaza los valores de ejemplo por los de tu entorno):

```env
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_supabase_anon_key
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=tu_google_web_client_id.apps.googleusercontent.com
```

### 4. Base de datos (Supabase)

Ejecuta el script `supabase/schema.sql` en el SQL Editor de tu proyecto en Supabase para crear las tablas (`profiles`, `categories`, `sellers`, `products`, `favorites`, `orders`, `order_items`), el trigger `on_auth_user_created` y los datos semilla iniciales.

> **Nota técnica:** En `supabase/schema.sql`, Row Level Security (RLS) está deshabilitado (`DISABLE ROW LEVEL SECURITY`) para acceso directo de lectura/escritura en desarrollo.

### 5. Ejecutar la aplicación

```bash
npm start          # Inicia Expo Dev Server
npm run android    # Compila y ejecuta en Android
npm run ios        # Compila y ejecuta en iOS
npm run web        # Inicia la versión web
```
