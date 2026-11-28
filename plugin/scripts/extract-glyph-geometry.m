#import <Foundation/Foundation.h>
#import <AppKit/AppKit.h>
#import <CoreText/CoreText.h>

static void pathStep(void *info,const CGPathElement *element){
 NSMutableString *s=(__bridge NSMutableString *)info;
 CGPoint *p=element->points;
 switch(element->type){
  case kCGPathElementMoveToPoint:[s appendFormat:@"M%.3f %.3f",p[0].x,-p[0].y];break;
  case kCGPathElementAddLineToPoint:[s appendFormat:@"L%.3f %.3f",p[0].x,-p[0].y];break;
  case kCGPathElementAddQuadCurveToPoint:[s appendFormat:@"Q%.3f %.3f %.3f %.3f",p[0].x,-p[0].y,p[1].x,-p[1].y];break;
  case kCGPathElementAddCurveToPoint:[s appendFormat:@"C%.3f %.3f %.3f %.3f %.3f %.3f",p[0].x,-p[0].y,p[1].x,-p[1].y,p[2].x,-p[2].y];break;
  case kCGPathElementCloseSubpath:[s appendString:@"Z"];break;
 }
}

int main(int argc,const char *argv[]){
 @autoreleasepool{
  if(argc!=5){fprintf(stderr,"usage: extract-glyph-geometry fontName text output.json output.png\n");return 2;}
  NSString *fontName=[NSString stringWithUTF8String:argv[1]],*text=[NSString stringWithUTF8String:argv[2]];
  NSString *jsonPath=[NSString stringWithUTF8String:argv[3]],*pngPath=[NSString stringWithUTF8String:argv[4]];
  CTFontRef font=CTFontCreateWithName((__bridge CFStringRef)fontName,160,NULL);
  NSString *actual=(__bridge_transfer NSString *)CTFontCopyPostScriptName(font);
  if([actual isEqualToString:@"LastResort"]){fprintf(stderr,"font unavailable\n");return 3;}
  NSAttributedString *attr=[[NSAttributedString alloc] initWithString:text attributes:@{(__bridge NSString *)kCTFontAttributeName:(__bridge id)font,(__bridge NSString *)kCTLigatureAttributeName:@1}];
  CTLineRef line=CTLineCreateWithAttributedString((__bridge CFAttributedStringRef)attr);
  CGFloat ascent=0,descent=0,leading=0;
  double width=CTLineGetTypographicBounds(line,&ascent,&descent,&leading);
  NSMutableArray *glyphs=[NSMutableArray array];
  CFArrayRef runs=CTLineGetGlyphRuns(line);
  for(CFIndex r=0;r<CFArrayGetCount(runs);r++){
   CTRunRef run=(CTRunRef)CFArrayGetValueAtIndex(runs,r);CFIndex n=CTRunGetGlyphCount(run);
   CGGlyph *codes=calloc(n,sizeof(CGGlyph));CGPoint *positions=calloc(n,sizeof(CGPoint));CFIndex *indices=calloc(n,sizeof(CFIndex));
   CTRunGetGlyphs(run,CFRangeMake(0,0),codes);CTRunGetPositions(run,CFRangeMake(0,0),positions);CTRunGetStringIndices(run,CFRangeMake(0,0),indices);
   CTFontRef runFont=(__bridge CTFontRef)CFDictionaryGetValue(CTRunGetAttributes(run),kCTFontAttributeName);
   for(CFIndex i=0;i<n;i++){
    CGPathRef path=CTFontCreatePathForGlyph(runFont,codes[i],NULL);if(!path)continue;
    NSMutableString *d=[NSMutableString string];CGPathApply(path,(__bridge void *)d,pathStep);
    CGRect box=CGPathGetBoundingBox(path);
    [glyphs addObject:@{@"id":[NSString stringWithFormat:@"glyph-%ld",(long)glyphs.count],@"glyphCode":@(codes[i]),@"utf16Index":@(indices[i]),@"x":@(positions[i].x),@"y":@(-positions[i].y),@"inkBox":@[@(box.origin.x),@(-box.origin.y-box.size.height),@(box.size.width),@(box.size.height)],@"path":d}];
    CGPathRelease(path);
   }
   free(codes);free(positions);free(indices);
  }
  NSDictionary *output=@{@"text":text,@"fontPostScriptName":actual,@"fontSize":@160,@"width":@(width),@"ascent":@(ascent),@"descent":@(descent),@"glyphs":glyphs};
  NSData *json=[NSJSONSerialization dataWithJSONObject:output options:NSJSONWritingPrettyPrinted error:NULL];
  [json writeToFile:jsonPath atomically:YES];
  size_t bw=(size_t)ceil(width)+48,bh=(size_t)ceil(ascent+descent)+48;
  CGColorSpaceRef space=CGColorSpaceCreateDeviceRGB();
  CGContextRef ctx=CGBitmapContextCreate(NULL,bw,bh,8,bw*4,space,kCGImageAlphaPremultipliedLast);
  CGContextSetRGBFillColor(ctx,0,0,0,0);CGContextClearRect(ctx,CGRectMake(0,0,bw,bh));
  CGContextSetRGBFillColor(ctx,1,1,1,1);CGContextSetTextMatrix(ctx,CGAffineTransformIdentity);
  CGContextSetTextPosition(ctx,24,24+descent);CTLineDraw(line,ctx);
  CGImageRef image=CGBitmapContextCreateImage(ctx);NSBitmapImageRep *rep=[[NSBitmapImageRep alloc] initWithCGImage:image];
  [[rep representationUsingType:NSBitmapImageFileTypePNG properties:@{}] writeToFile:pngPath atomically:YES];
  CGImageRelease(image);CGContextRelease(ctx);CGColorSpaceRelease(space);CFRelease(line);CFRelease(font);
  printf("%s glyphs=%lu width=%.2f\n",actual.UTF8String,(unsigned long)glyphs.count,width);
 }
 return 0;
}
