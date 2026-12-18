"use client";

import { useEffect, useRef, useState } from "react";
import { Dropdown, type DropdownProps } from "@/components/Dropdown";

type FormSelectProps = Omit<DropdownProps, "value" | "onChange" | "name"> & {
  name: string;
  defaultValue: string;
};

export function FormSelect({ defaultValue, ...props }: FormSelectProps) {
  const [value, setValue] = useState(defaultValue);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const form = container.current?.closest("form");
    function reset() { setValue(defaultValue); }
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [defaultValue]);

  return <div ref={container}>
    <Dropdown {...props} value={value} onChange={setValue} />
  </div>;
}
