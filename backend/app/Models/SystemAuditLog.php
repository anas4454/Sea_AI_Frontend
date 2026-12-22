<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Explicitly Importing Related Models
use App\Models\User;

class SystemAuditLog extends Model
{
    use HasFactory;

   
    protected $fillable = [
        'user_id',
        'action',
        'details',
        'ip_address',
    ];


    protected function casts(): array
    {
        return [
            'details' => 'array',
        ];
    }


    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
