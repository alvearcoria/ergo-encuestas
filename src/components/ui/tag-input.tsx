
'use client';
import React, { useState } from 'react';
import { Input } from './input';
import { Button } from './button';
import { X } from 'lucide-react';
import { Badge } from './badge';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from './command';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

interface TagInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  suggestions?: string[];
  tags?: string[];
  onTagsChange: (tags: string[]) => void;
}

export const TagInput = React.forwardRef<HTMLInputElement, TagInputProps>(
  ({ suggestions = [], placeholder, tags = [], onTagsChange, ...props }, ref) => {
    const [inputValue, setInputValue] = useState('');
    const [isPopoverOpen, setPopoverOpen] = useState(false);

    const addTag = (tag: string) => {
      const newTag = tag.trim();
      if (newTag && !tags.includes(newTag)) {
        onTagsChange([...tags, newTag]);
      }
      setInputValue('');
      setPopoverOpen(false);
    };

    const removeTag = (tagToRemove: string) => {
      onTagsChange(tags.filter(tag => tag !== tagToRemove));
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && inputValue) {
        e.preventDefault();
        addTag(inputValue);
      } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
        removeTag(tags[tags.length - 1]);
      }
    };
    
    const filteredSuggestions = suggestions.filter(s => 
        s.toLowerCase().includes(inputValue.toLowerCase()) && !tags.includes(s)
    );

    return (
        <Popover open={isPopoverOpen} onOpenChange={setPopoverOpen}>
            <div className="flex flex-wrap gap-2 rounded-md border border-input p-2 items-center">
                {tags.map(tag => (
                <Badge key={tag} variant="secondary">
                    {tag}
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-4 w-4 ml-1"
                        onClick={() => removeTag(tag)}
                    >
                    <X className="w-3 h-3" />
                    </Button>
                </Badge>
                ))}
                <PopoverTrigger asChild>
                    <Input
                        {...props}
                        ref={ref}
                        type="text"
                        placeholder={placeholder}
                        value={inputValue}
                        onChange={(e) => {
                            setInputValue(e.target.value);
                            if(!isPopoverOpen) {
                                setPopoverOpen(true);
                            }
                        }}
                        onKeyDown={handleKeyDown}
                        className="flex-1 border-0 shadow-none focus-visible:ring-0 h-7"
                    />
                </PopoverTrigger>
            </div>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                 <Command>
                    <CommandInput value={inputValue} onValueChange={setInputValue} placeholder="Buscar o crear etiqueta..." />
                    <CommandList>
                        <CommandEmpty>No se encontraron sugerencias.</CommandEmpty>
                        <CommandGroup heading={filteredSuggestions.length > 0 ? "Sugerencias" : undefined}>
                           {filteredSuggestions.map((suggestion) => (
                             <CommandItem
                               key={suggestion}
                               value={suggestion}
                               onSelect={() => addTag(suggestion)}
                             >
                               {suggestion}
                             </CommandItem>
                           ))}
                        </CommandGroup>
                         {inputValue && !filteredSuggestions.includes(inputValue) && (
                             <CommandGroup heading="Crear nueva etiqueta">
                                 <CommandItem onSelect={() => addTag(inputValue)}>
                                    Crear "{inputValue}"
                                 </CommandItem>
                             </CommandGroup>
                         )}
                    </CommandList>
                </Command>
            </PopoverContent>
      </Popover>
    );
  }
);

TagInput.displayName = 'TagInput';

    