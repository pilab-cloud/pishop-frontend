import { whenSibling } from "@/fields/conditions";
import { withTabs } from "@/fields/tabs";
import { categorySelectField } from "@/fields/category-select";
import { collectionSelectField } from "@/fields/collection-select";
import type { Block } from "payload";
import { productSelectField } from "@/fields/product-select";

export const ProductShowcaseBlock: Block = {
  slug: "productShowcase",
  interfaceName: "ProductShowcaseProps",
  imageURL: "/blocks/product-showcase.webp",
  fields: withTabs([
    {
      name: "title",
      type: "text",
      admin: {
        description: "Optional title for this showcase section",
      },
    },
    {
      name: "subtitle",
      type: "text",
      admin: {
        description: "Optional subtitle",
      },
    },
    {
      name: "showcaseType",
      type: "select",
      required: true,
      defaultValue: "products",
      options: [
        {
          label: "Product Grid",
          value: "products",
        },
        {
          label: "Category Showcase",
          value: "category",
        },
        {
          label: "Collection Preview",
          value: "collection",
        },
        {
          label: "Brand Showcase",
          value: "brand",
        },
        {
          label: "Seasonal Products",
          value: "seasonal",
        },
      ],
      admin: {
        description: "Type of content to showcase",
      },
    },
    {
      name: "source",
      type: "select",
      required: true,
      defaultValue: "manual",
      options: [
        {
          label: "Manual Selection",
          value: "manual",
        },
        {
          label: "From Promotional Content",
          value: "promotionalContent",
        },
        {
          label: "Dynamic (Auto-populated)",
          value: "dynamic",
        },
      ],
      admin: {
        description: "How to source the showcase content",
      },
    },
    categorySelectField({
      name: "category",
      overrides: {
        admin: {
          description: "Category to showcase",
          condition: whenSibling("showcaseType", "category"),
        },
      },
    }),
    collectionSelectField({
      name: "collection",
      overrides: {
        admin: {
          description: "Collection to showcase",
          condition: whenSibling("showcaseType", "collection"),
        },
      },
    }),
    {
      name: "promotionalContent",
      type: "relationship",
      relationTo: "promotionalContent",
      admin: {
        description: "Select promotional content to display",
        condition: whenSibling("source", "promotionalContent"),
      },
    },
    {
      name: "products",
      type: "array",
      maxRows: 20,
      admin: {
        description: "Products to showcase",
        condition: whenSibling("source", "manual"),
      },
      fields: [
        productSelectField({
          name: "productId",
          required: true,
          overrides: {
            admin: {
              description: "Select product from storefront",
            },
          },
        }),
        {
          name: "highlight",
          type: "checkbox",
          admin: {
            description: "Highlight this product (larger, different styling)",
          },
        },
        {
          name: "customTitle",
          type: "text",
          admin: {
            description: "Custom display title",
          },
        },
        {
          name: "badge",
          type: "text",
          admin: {
            description: "Badge text (e.g., 'NEW', 'POPULAR')",
          },
        },
      ],
    },
    {
      name: "dynamicSettings",
      type: "group",
      admin: {
        description: "Settings for dynamic content",
        condition: whenSibling("source", "dynamic"),
      },
      fields: [
        {
          name: "sortBy",
          type: "select",
          defaultValue: "newest",
          options: [
            { label: "Newest First", value: "newest" },
            { label: "Price: Low to High", value: "priceAsc" },
            { label: "Price: High to Low", value: "priceDesc" },
            { label: "Most Popular", value: "popular" },
            { label: "Best Selling", value: "bestSelling" },
            { label: "Random", value: "random" },
          ],
        },
        {
          name: "filterBy",
          type: "group",
          fields: [
            categorySelectField({
              name: "category",
              overrides: {
                admin: {
                  description: "Only show products from this category",
                },
              },
            }),
            {
              name: "priceRange",
              type: "group",
              fields: [
                {
                  name: "min",
                  type: "number",
                  admin: {
                    description: "Minimum price",
                  },
                },
                {
                  name: "max",
                  type: "number",
                  admin: {
                    description: "Maximum price",
                  },
                },
              ],
            },
            {
              name: "tags",
              type: "text",
              admin: {
                description: "Filter by tags (comma-separated)",
              },
            },
          ],
        },
      ],
    },
    {
      name: "layout",
      type: "group",
      admin: {
        description: "Layout and display settings",
      },
      fields: [
        {
          name: "style",
          type: "select",
          defaultValue: "grid",
          options: [
            { label: "Grid", value: "grid" },
            { label: "Carousel", value: "carousel" },
            { label: "Masonry", value: "masonry" },
            { label: "List", value: "list" },
            { label: "Hero + Grid", value: "heroGrid" },
          ],
        },
        {
          name: "columns",
          type: "select",
          defaultValue: "4",
          options: [
            { label: "2 Columns", value: "2" },
            { label: "3 Columns", value: "3" },
            { label: "4 Columns", value: "4" },
            { label: "5 Columns", value: "5" },
            { label: "6 Columns", value: "6" },
          ],
          admin: {
            condition: whenSibling("style", "grid", "masonry"),
          },
        },
        {
          name: "aspectRatio",
          type: "select",
          defaultValue: "square",
          options: [
            { label: "Square (1:1)", value: "square" },
            { label: "Portrait (3:4)", value: "portrait" },
            { label: "Landscape (4:3)", value: "landscape" },
            { label: "Wide (16:9)", value: "wide" },
          ],
        },
        {
          name: "spacing",
          type: "select",
          defaultValue: "normal",
          options: [
            { label: "Tight", value: "tight" },
            { label: "Normal", value: "normal" },
            { label: "Loose", value: "loose" },
          ],
        },
      ],
    },
    {
      name: "contentSettings",
      type: "group",
      admin: {
        description: "What content to show on products",
      },
      fields: [
        {
          name: "showTitle",
          type: "checkbox",
          defaultValue: true,
        },
        {
          name: "showPrice",
          type: "checkbox",
          defaultValue: true,
        },
        {
          name: "showComparePrice",
          type: "checkbox",
          defaultValue: true,
        },
        {
          name: "showBadges",
          type: "checkbox",
          defaultValue: true,
        },
        {
          name: "showQuickAdd",
          type: "checkbox",
          defaultValue: false,
          admin: {
            description: "Show quick add to cart button",
          },
        },
        {
          name: "hoverEffect",
          type: "select",
          defaultValue: "zoom",
          options: [
            { label: "Zoom Image", value: "zoom" },
            { label: "Lift Card", value: "lift" },
            { label: "Show Overlay", value: "overlay" },
            { label: "None", value: "none" },
          ],
        },
      ],
    },
    {
      name: "callToAction",
      type: "group",
      admin: {
        description: "Section call-to-action",
      },
      fields: [
        {
          name: "text",
          type: "text",
          admin: {
            description: "Button text",
          },
        },
        {
          name: "link",
          type: "text",
          admin: {
            description: "URL or path",
          },
        },
        {
          name: "position",
          type: "select",
          options: [
            { label: "End of section", value: "end" },
            { label: "Top right", value: "topRight" },
            { label: "Bottom center", value: "bottomCenter" },
          ],
          defaultValue: "end",
        },
      ],
    },
  ], {
    Content: [
      "title",
      "subtitle",
      "showcaseType",
      "source",
      "category",
      "collection",
      "promotionalContent",
      "products",
      "dynamicSettings",
    ],
    Display: ["layout", "contentSettings"],
    "Call to action": ["callToAction"],
  }),
};
