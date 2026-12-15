import {supportEmailInput,supportEmailTemplate,supportEmailKey,supportEmailFingerprint} from '@/lib/supportEmail';
const submissionId='00000000-0000-4000-8000-000000000000';
it('requires one stored recipient and deliberate confirmation',()=>{
 const input={submissionId,expectedEmail:'member@example.invalid',subject:'Your enquiry',content:'Hello',confirmed:true};
 expect(supportEmailInput.safeParse({...input,recipientId:'account'}).success).toBe(true);
 expect(supportEmailInput.safeParse({...input,enquiryId:submissionId,recipientId:'account'}).success).toBe(false);
 expect(supportEmailInput.safeParse({...input,recipientId:'account',confirmed:false}).success).toBe(false);
 expect(supportEmailInput.safeParse({...input,recipientId:'account',subject:'Bad\nsubject'}).success).toBe(false);
 expect(supportEmailInput.safeParse({...input,recipientId:'account',to:'external@example.invalid'}).success).toBe(false);
});
it('escapes HTML and binds retries to sender, recipient and original content',()=>{
 const email=supportEmailTemplate('<script>','<img src=x onerror=alert(1)>');
 expect(email.html).toContain('&lt;script&gt;');
 expect(email.html).not.toContain('<img src=x');
 expect(supportEmailKey('admin',submissionId)).not.toBe(supportEmailKey('other',submissionId));
 expect(supportEmailFingerprint('a@example.invalid','Hello','Body')).not.toBe(supportEmailFingerprint('b@example.invalid','Hello','Body'));
});
