<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OutdoorTileCacheTest extends TestCase
{
    use RefreshDatabase;

    public function test_outdoor_page_exposes_tile_cache_settings_from_config(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('outdoor.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Outdoor/Index')
                ->where('tileCache.max_mb', (int) config('geolevel.outdoor.tile_cache_max_mb'))
                ->where('tileCache.ttl_days', (int) config('geolevel.outdoor.tile_cache_ttl_days'))
                ->where('tileCache.trim_every', (int) config('geolevel.outdoor.tile_cache_trim_every'))
                ->etc()
            );
    }
}
