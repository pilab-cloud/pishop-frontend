"use client";

import { useActionState } from "react";
import { FancyTitle } from "../fancy-title";
import { Input } from "./input";
import {
  subscribeToNewsletter,
  type NewsletterFormState,
} from "@/lib/actions/newsletter";

const initialState: NewsletterFormState = { success: false };

/**
 * Footer newsletter signup. Stores the address in Payload
 * (`newsletter-subscribers`) through a server action.
 */
export const SubscribeForm = () => {
  const [state, formAction, pending] = useActionState(
    subscribeToNewsletter,
    initialState,
  );

  return (
    <form action={formAction} className="w-full page-gray-950 text-white">
      <div className="mx-auto px-4 md:px-12 py-8 max-w-[1280px]">
        <div className="flex flex-col lg:flex-row gap-5 justify-center content-center">
          <div className="font-medium uppercase my-auto">
            <button type="submit" disabled={pending} className="underline text-primary cursor-pointer">
              Subscribe
            </button>{" "}
            to newsletter
          </div>
          <div className="my-auto">
            and receive{" "}
            <span className="italic">
              <FancyTitle label="$20" />
            </span>{" "}
            coupon for first shopping
          </div>

          <div className="flex-1">
            <div className="flex gap-2">
              <Input
                type="email"
                name="email"
                id="newsletter-email"
                placeholder="Email address"
                aria-label="Email address"
                required
                className="border-2 transition-all duration-300 border-gray-600 px-3 py-2 w-full bg-gray-800 text-white focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                disabled={pending}
                className="shrink-0 bg-primary px-4 py-2 text-sm font-semibold uppercase text-black disabled:opacity-60"
              >
                {pending ? "..." : "Join"}
              </button>
            </div>
            {state.message && (
              <p
                className={`mt-2 text-xs ${state.success ? "text-green-400" : "text-red-300"}`}
                role="status"
              >
                {state.message}
              </p>
            )}
          </div>
        </div>
      </div>
    </form>
  );
};
