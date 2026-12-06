import { NextResponse, type NextRequest } from 'next/server';

import {
  CREATED_IN_FORM,
  CREATED_IN_FORM_SECONDS,
  isPageCreate,
  studioRedirect,
} from '@/studio/lib/entry';

/** Opening a page in Payload's admin goes to the studio's editor (studio-in-admin.md §3). */
export function proxy(request: NextRequest) {
  const url = request.nextUrl;
  if (isPageCreate(url)) {
    const response = NextResponse.next();
    response.cookies.set(CREATED_IN_FORM, '1', {
      path: '/admin/collections/pages',
      maxAge: CREATED_IN_FORM_SECONDS,
      httpOnly: true,
      sameSite: 'lax',
    });
    return response;
  }
  const createdInForm = request.cookies.has(CREATED_IN_FORM);
  const to = studioRedirect(url, request.method, request.headers.get('referer'), createdInForm);
  if (to) return NextResponse.redirect(new URL(to, request.url));
  const response = NextResponse.next();
  // Used once: the new page's own address.
  if (createdInForm)
    response.cookies.delete({ name: CREATED_IN_FORM, path: '/admin/collections/pages' });
  return response;
}

export const config = {
  // A page's edit address and Payload's create form (`:id` matches "create"); nothing else
  // reaches this proxy.
  matcher: ['/admin/collections/pages/:id'],
};
