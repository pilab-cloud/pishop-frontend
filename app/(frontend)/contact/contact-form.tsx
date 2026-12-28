"use client";

import { Button } from "@/components/ui/button";
import {
  FloatingLabelInput,
  FloatingTextarea,
} from "@/components/ui/floating-label-input";
import { useActionState, useEffect, useRef } from "react";
import { track } from "@/lib/analytics";
import { submitContactMessage, type ContactFormState } from "./actions";

const initialState: ContactFormState = {
  success: false,
  errors: {},
};

export function ContactForm() {
  const [state, formAction, pending] = useActionState(
    submitContactMessage,
    initialState,
  );
  const prevStateRef = useRef<ContactFormState>(initialState);

  useEffect(() => {
    if (state !== prevStateRef.current) {
      prevStateRef.current = state;
      if (state.success) {
        track({
          name: "generate_lead",
          params: { lead_type: "contact", form_location: "contact_page" },
        });
      }
    }
  }, [state]);

  const errors = state.errors || {};

  return (
    <form action={formAction} className="flex flex-col gap-8" method="POST">
      <div className="flex flex-row gap-4 w-full">
        <FloatingLabelInput
          type="text"
          label="Your Name"
          required
          name="name"
        />
        <FloatingLabelInput
          type="email"
          label="Your Email"
          required
          name="email"
        />
      </div>

      <FloatingLabelInput
        type="text"
        label="Subject"
        required
        name="subject"
        className="w-full"
      />

      <FloatingTextarea
        label="Message"
        required
        name="message"
        className="w-full"
        rows={8}
      />

      {(errors.name || errors.email || errors.subject || errors.message) && (
        <ul className="list-inside list-disc text-sm text-destructive">
          {[...(errors.name || []), ...(errors.email || []), ...(errors.subject || []), ...(errors.message || [])].map(
            (error) => (
              <li key={error}>{error}</li>
            ),
          )}
        </ul>
      )}

      {state.message && (
        <p
          className={`text-sm ${state.success ? "text-success" : "text-destructive"}`}
          role="status"
        >
          {state.message}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Submitting..." : "Submit"}
      </Button>
    </form>
  );
}
