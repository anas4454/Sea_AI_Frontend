<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Explicitly Importing Related Models
use App\Models\User;

class SkillProfile extends Model
{
    use HasFactory;

    
    protected $fillable = [
        'developer_id',
        'skill_name',
        'score',
        'level',
    ];


    protected function casts(): array
    {
        return [
            'score' => 'integer',
        ];
    }


    public function developer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'developer_id');
    }
}
