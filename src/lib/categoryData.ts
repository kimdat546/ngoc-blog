import { cache } from 'react';
import { publishedEntries } from './contentful';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  parentId?: string;
  showInMenu?: boolean;
  menuOrder?: number;
}

function transformContentfulCategory(entry: any): Category {
  const fields = entry.fields;
  return {
    id: entry.sys.id,
    name: fields.name,
    slug: fields.slug,
    description:
      typeof fields.description === 'string' && fields.description.trim()
        ? fields.description.trim()
        : undefined,
    parentId: fields.parent?.sys?.id,
    showInMenu: fields.showInMenu === true,
    menuOrder: typeof fields.menuOrder === 'number' ? fields.menuOrder : undefined,
  };
}

export const getCategories = cache(async (): Promise<Category[]> =>
  (await publishedEntries('category')).map(transformContentfulCategory)
);

export const getCategoryById = async (id: string) =>
  (await getCategories()).find((c) => c.id === id) ?? null;

export interface MenuCategory extends Category {
  children: Category[];
}

const byMenuOrder = (a: Category, b: Category) => {
  const ao = a.menuOrder ?? Number.MAX_SAFE_INTEGER;
  const bo = b.menuOrder ?? Number.MAX_SAFE_INTEGER;
  return ao - bo || a.name.localeCompare(b.name, 'vi');
};

// Top-level categories (no parent) with showInMenu=true, sorted by menuOrder asc,
// each with its child categories (same ordering) for the header dropdown.
export const getMenuCategories = async (): Promise<MenuCategory[]> => {
  const all = await getCategories();
  return all
    .filter((c) => !c.parentId && c.showInMenu)
    .sort(byMenuOrder)
    .map((parent) => ({
      ...parent,
      children: all.filter((c) => c.parentId === parent.id).sort(byMenuOrder),
    }));
};

export const getCategoryBySlug = async (slug: string) =>
  (await getCategories()).find((c) => c.slug === slug) ?? null;

export const getChildCategories = async (parentId: string) =>
  (await getCategories()).filter((c) => c.parentId === parentId);
