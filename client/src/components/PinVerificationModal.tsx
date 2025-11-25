
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock } from "lucide-react";

interface PinVerificationModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userId: string;
  userName: string;
}

export function PinVerificationModal({ open, onClose, onSuccess, userId, userName }: PinVerificationModalProps) {
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);

  console.log('🔐 PinVerificationModal render:', {
    open,
    userId,
    userName,
    pin: pin ? `[${pin.length} chars]` : 'empty',
    propsReceived: { open, userId, userName }
  });

  // Log when the modal opens or closes
  React.useEffect(() => {
    if (open) {
      console.log('🔓 PIN Modal OPENED for user:', { userId, userName });
    } else {
      console.log('🔒 PIN Modal CLOSED');
    }
  }, [open, userId, userName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('🔐 PIN submission started');
    
    if (pin.length !== 4) {
      console.log('❌ PIN validation failed: length is', pin.length);
      alert("El PIN debe tener 4 dígitos");
      return;
    }

    console.log('📡 Sending PIN verification request for user:', userId);
    setLoading(true);
    
    try {
      const response = await fetch(`/api/users/${userId}/verify-pin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pin }),
      });

      console.log('📡 PIN verification response:', response.status);

      if (!response.ok) {
        throw new Error("Error al verificar PIN");
      }

      const result = await response.json();
      console.log('🔐 PIN verification result:', result);
      
      if (result.valid) {
        console.log('✅ PIN is valid, calling onSuccess');
        onSuccess();
        setPin("");
      } else {
        console.log('❌ PIN is invalid');
        alert("PIN incorrecto");
      }
    } catch (error) {
      console.error("❌ Error verifying PIN:", error);
      alert("Error al verificar PIN");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Lock className="h-6 w-6" />
            Verificar PIN de {userName}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="pin" className="text-lg font-medium">
              Ingrese su PIN de 4 dígitos
            </Label>
            <Input
              id="pin"
              type="password"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '');
                setPin(value);
              }}
              className="text-center text-2xl tracking-widest"
              placeholder="••••"
              autoFocus
            />
          </div>
          
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={loading || pin.length !== 4}
            >
              {loading ? "Verificando..." : "Verificar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
